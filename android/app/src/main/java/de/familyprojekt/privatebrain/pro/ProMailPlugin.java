package de.familyprojekt.privatebrain.pro;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.text.InputType;
import android.view.ContextThemeWrapper;
import android.view.View;
import android.view.inputmethod.EditorInfo;
import android.widget.ArrayAdapter;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.Spinner;
import android.widget.TextView;
import androidx.appcompat.app.AlertDialog;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.util.UUID;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicBoolean;
import javax.mail.AuthenticationFailedException;
import javax.mail.MessagingException;
import javax.net.ssl.SSLException;
import org.json.JSONArray;
import org.json.JSONObject;

/** Named mail operations only. Credentials are collected by Android, never by the page. */
@CapacitorPlugin(name = "ProMail")
public class ProMailPlugin extends Plugin {
    private final ExecutorService worker = Executors.newSingleThreadExecutor();
    private MailEngine engine;
    private EncryptedMailStore storage;
    private Vault vault;
    @Override public void load() {
        storage = new EncryptedMailStore(getContext());
        vault = Vault.get(getContext());
        engine = new MailEngine(storage, new MailEngine.OAuthProvider() {
            public String token(String email) throws Exception { return ((MainActivity)getActivity()).google().token(email); }
            public void invalidate(String token) { ((MainActivity)getActivity()).google().invalidate(token); }
        }, vault);
    }
    /** Accounts, drafts and send records follow into the chosen folder; failure never blocks mail. */
    private void backup() {
        worker.execute(() -> {
            try { if (vault.configured() && vault.unlocked()) vault.backupMailStore(storage); }
            catch (Exception ignored) { /* The next change or "Jetzt sichern" writes the snapshot again. */ }
        });
    }
    private interface Work { JSONObject run() throws Exception; }
    private void perform(PluginCall call, Work work) {
        worker.execute(() -> {
            try { call.resolve(JSObject.fromJSONObject(work.run())); }
            catch (Exception error) { call.reject("Mail operation unavailable", code(error)); }
        });
    }
    static String code(Exception error) {
        Throwable current = error;
        for (int i = 0; i < 15 && current != null; i++) {
            if (current instanceof AppNetwork.Blocked) return "APP_OFFLINE";
            if (current instanceof MailFailure) return ((MailFailure) current).code;
            if (current instanceof VaultCrypto.Failure) return current.getMessage();
            if (current instanceof SecurityException) return "VAULT_FOLDER_UNAVAILABLE";
            if (current instanceof SSLException) return "TLS_FAILED";
            if (current instanceof AuthenticationFailedException) return "AUTH_FAILED";
            if (current instanceof java.security.GeneralSecurityException) return "VAULT_UNAVAILABLE";
            if (current instanceof java.io.IOException && "MESSAGE_TOO_LARGE".equals(current.getMessage())) return "MESSAGE_TOO_LARGE";
            if (current instanceof java.io.IOException && current.getMessage() != null && current.getMessage().startsWith("Can't verify identity of server")) return "TLS_FAILED";
            current = current.getCause() != null ? current.getCause() :
                current instanceof MessagingException ? ((MessagingException) current).getNextException() : null;
        }
        if (error instanceof org.json.JSONException || error instanceof IllegalArgumentException) return "INVALID_INPUT";
        if ("MESSAGE_TOO_LARGE".equals(error.getMessage())) return "MESSAGE_TOO_LARGE";
        return "CONNECTION_FAILED";
    }
    private String required(PluginCall call, String field) throws MailFailure {
        String value = call.getString(field);
        if (value == null || value.isEmpty()) throw new MailFailure("INVALID_INPUT");
        return value;
    }
    private MailAccount account(PluginCall call) throws Exception { return engine.account(required(call, "account")); }
    private JSONObject draft(PluginCall call) throws MailFailure {
        JSONObject value = call.getObject("draft");
        if (value == null) throw new MailFailure("INVALID_INPUT");
        return value;
    }
    @PluginMethod public void accounts(PluginCall call) { perform(call, () -> new JSONObject().put("items", engine.accounts())); }
    @PluginMethod public void removeAccount(PluginCall call) { perform(call, () -> { engine.removeAccount(required(call, "account")); return new JSONObject().put("ok", true); }); backup(); }
    @PluginMethod public void folders(PluginCall call) { perform(call, () -> new JSONObject().put("items", engine.folders(account(call)))); }
    @PluginMethod public void createFolder(PluginCall call) { perform(call, () -> { engine.createFolder(account(call), required(call, "name")); return new JSONObject().put("ok", true); }); }
    @PluginMethod public void messages(PluginCall call) { perform(call, () -> engine.messages(account(call), required(call, "folder"), call.getData().optLong("before", 0))); }
    @PluginMethod public void index(PluginCall call) { perform(call, () -> engine.index(account(call), required(call, "folder"), call.getData().optLong("since", -1), call.getData().optLong("before", 0))); }
    @PluginMethod public void locate(PluginCall call) { perform(call, () -> engine.locate(account(call), required(call, "folder"), required(call, "messageId"))); }
    @PluginMethod public void indexText(PluginCall call) { perform(call, () -> engine.indexText(account(call), required(call, "folder"), required(call, "validity"), call.getData().optJSONArray("uids"))); }
    @PluginMethod public void message(PluginCall call) { perform(call, () -> recentMessage(call)); }
    // Klaus 27.11.2026: „dass das Öffnen der Anhänge schneller geht“. A tap on an attachment fetched the whole mail from the
    // provider a second time. The last mails fetched (opened or prefetched) now stay briefly in memory, so the attachment
    // opens from there; on a slow line that saves the full download. Only this run of the app, never on disk.
    private static final int RECENT_MAILS = 4, RECENT_CHARS = 24_000_000;
    private final java.util.LinkedHashMap<String, JSONObject> recent = new java.util.LinkedHashMap<>(8, .75f, true);
    private static String recentKey(String account, String folder, String validity, long uid) { return account + "\n" + folder + "\n" + validity + "\n" + uid; }
    private static long weight(JSONObject mail) {
        long chars = mail.optString("html", "").length() + mail.optString("text", "").length() + mail.optString("raw", "").length();
        JSONArray files = mail.optJSONArray("attachments");
        if (files != null) for (int i = 0; i < files.length(); i++) { JSONObject f = files.optJSONObject(i); if (f != null) chars += f.optString("data", "").length(); }
        return chars;
    }
    private JSONObject recentMessage(PluginCall call) throws Exception {
        String id = required(call, "account"), folder = required(call, "folder"), validity = required(call, "validity");
        long uid = call.getData().optLong("uid", -1);
        String key = recentKey(id, folder, validity, uid);
        synchronized (recent) { JSONObject hit = recent.get(key); if (hit != null) return hit; }
        JSONObject mail = engine.message(engine.account(id), folder, validity, uid);
        if (weight(mail) <= RECENT_CHARS) synchronized (recent) {
            recent.put(key, mail);
            long total = 0; for (JSONObject m : recent.values()) total += weight(m);
            java.util.Iterator<JSONObject> oldest = recent.values().iterator();
            while (oldest.hasNext() && (recent.size() > RECENT_MAILS || total > RECENT_CHARS)) { JSONObject m = oldest.next(); if (m == mail) break; total -= weight(m); oldest.remove(); }
        }
        return mail;
    }
    /** A mail that left its folder or lost its stored attachments is not served from memory again. */
    private void forgetRecent(PluginCall call, JSONArray uids) {
        String id = call.getString("account", ""), folder = call.getString("folder", ""), validity = call.getString("validity", "");
        synchronized (recent) {
            if (uids == null) { recent.remove(recentKey(id, folder, validity, call.getData().optLong("uid", -1))); return; }
            for (int i = 0; i < uids.length(); i++) recent.remove(recentKey(id, folder, validity, uids.optLong(i, -1)));
        }
    }
    private static boolean flagOnly(String action) { return action != null && java.util.Arrays.asList("read", "unread", "star", "unstar").contains(action); }
    @PluginMethod public void action(PluginCall call) { perform(call, () -> {
        if (!flagOnly(call.getString("action"))) forgetRecent(call, null);
        engine.action(account(call), required(call, "folder"), required(call, "validity"), call.getData().optLong("uid", -1), required(call, "action"), call.getString("target", ""));
        return new JSONObject().put("ok", true);
    }); }
    @PluginMethod public void actions(PluginCall call) { perform(call, () -> {
        if (!flagOnly(call.getString("action"))) forgetRecent(call, call.getData().optJSONArray("uids"));
        return engine.actions(account(call), required(call, "folder"), required(call, "validity"), call.getData().optJSONArray("uids"), required(call, "action"), call.getString("target", "")); }); }
    @PluginMethod public void unsubscribe(PluginCall call) { perform(call, () -> { Unsubscribe.Result r = Unsubscribe.oneClick(required(call, "url"), url -> (java.net.HttpURLConnection) url.openConnection()); return new JSONObject().put("ok", r.ok).put("status", r.status); }); }
    @PluginMethod public void send(PluginCall call) { perform(call, () -> engine.send(account(call), draft(call))); backup(); }
    @PluginMethod public void saveDraft(PluginCall call) { perform(call, () -> { engine.saveDraft(account(call), draft(call)); return new JSONObject().put("ok", true); }); backup(); }
    @PluginMethod public void forgetMessage(PluginCall call) { perform(call, () -> { forgetRecent(call, null); engine.forgetMessage(account(call), required(call, "folder"), required(call, "validity"), call.getData().optLong("uid", -1)); return new JSONObject().put("ok", true); }); }
    @PluginMethod public void saved(PluginCall call) { perform(call, () -> new JSONObject().put("items", engine.saved(required(call, "account")))); }
    @PluginMethod public void savedDraft(PluginCall call) { perform(call, () -> engine.savedDraft(required(call, "account"), required(call, "id"))); }

    @PluginMethod public void openOriginal(PluginCall call) {
        perform(call, () -> {
            byte[] bytes = engine.raw(account(call), required(call, "folder"), required(call, "validity"), call.getData().optLong("uid", -1));
            // Name aus dem Betreff (von der Seite, `emlName()`), bereinigt; sonst „mail.eml“ wie bisher.
            String name = emlDateiname(call.getString("name", ""));
            File file = staged(bytes, name);
            android.net.Uri uri = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", file);
            Intent intent = new Intent(Intent.ACTION_SEND).setType("message/rfc822").putExtra(Intent.EXTRA_STREAM, uri)
                .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            getActivity().runOnUiThread(() -> {
                try { getActivity().startActivity(Intent.createChooser(intent, name)); }
                catch (ActivityNotFoundException ignored) { /* No compatible external app installed. */ }
            });
            return new JSONObject().put("ok", true);
        });
    }
    /** Dateiname für eine geteilte .eml: bereinigt, immer mit Endung „.eml“, höchstens 120 Zeichen. */
    static String emlDateiname(String wunsch) throws Exception {
        String name = wunsch == null ? "" : wunsch.trim();
        if (name.toLowerCase(java.util.Locale.ROOT).endsWith(".eml")) name = name.substring(0, name.length() - 4);
        if (name.length() > 116) name = name.substring(0, 116);
        name = name.trim();
        return name.isEmpty() ? "mail.eml" : MailMime.filename(name + ".eml");
    }
    /** Unveränderte Quelle einer Mail (MIME mit eingebetteten Anhängen) für die Übergabe an die Familienakte
     *  über den gemeinsamen Pro-Tresor (Vertrag familienakte-uebergabe/1, höchstens 20 MiB). */
    @PluginMethod public void original(PluginCall call) {
        perform(call, () -> {
            byte[] bytes = engine.raw(account(call), required(call, "folder"), required(call, "validity"), call.getData().optLong("uid", -1));
            if (bytes.length > de.familyprojekt.tresor.Uebergaben.MAX_BYTES) throw new MailFailure("MESSAGE_TOO_LARGE");
            return new JSONObject().put("sourceBase64", android.util.Base64.encodeToString(bytes, android.util.Base64.NO_WRAP)).put("groesse", bytes.length);
        });
    }
    /** „An BookLedgerPro“ in der Pro-App mit Tresorordner: die .eml ins Übergabefach „Eingang-BookLedgerPro/Mails/“ (Schritt D2).
     *  Die Datei geht nicht durch die WebView; nur Name, Datum und ein kurzer Auszug kommen von der Seite. */
    @PluginMethod public void tresorMailAblegen(PluginCall call) {
        worker.execute(() -> {
            try {
                byte[] bytes = engine.raw(account(call), required(call, "folder"), required(call, "validity"), call.getData().optLong("uid", -1));
                String name = call.getString("name", "mail"), auszug = call.getString("auszug", "");
                long datum = call.getData().optLong("datum", 0);
                call.resolve(JSObject.fromJSONObject(ProTresorordner.get(getContext()).mailAblegen(bytes, name, datum, auszug == null ? "" : auszug, Vault.get(getContext()))));
            } catch (Exception error) { String code = ProVaultPlugin.tresorCode(error); call.reject(code, code); }
        });
    }
    /** Mail-Aufbewahrung (Klaus 09.12.2026): die ganze Mail als Kopie ins eigene Fach „Private Brain/Mail/“ des Pro-Tresors. */
    @PluginMethod public void tresorKopie(PluginCall call) {
        worker.execute(() -> {
            try {
                byte[] bytes = engine.raw(account(call), required(call, "folder"), required(call, "validity"), call.getData().optLong("uid", -1));
                String name = call.getString("name", "mail"), auszug = call.getString("auszug", "");
                long datum = call.getData().optLong("datum", 0);
                call.resolve(JSObject.fromJSONObject(ProTresorordner.get(getContext()).kopieAblegen(bytes, name, datum, auszug == null ? "" : auszug, Vault.get(getContext()))));
            } catch (Exception error) { String code = ProVaultPlugin.tresorCode(error); call.reject(code, code); }
        });
    }
    private File staged(byte[] data, String name) throws Exception {
        File exports = new File(getContext().getCacheDir(), "exports");
        if (!exports.isDirectory() && !exports.mkdirs()) throw new MailFailure("FILE_UNAVAILABLE");
        long now = System.currentTimeMillis(), used = 0;
        File[] old = exports.listFiles();
        if (old != null) for (File entry : old) {
            if (entry.getName().startsWith("mail-") && now - entry.lastModified() > 24L * 60 * 60 * 1000) { entfernen(entry); continue; }
            if (entry.isFile() || entry.getName().startsWith("mail-")) used += groesse(entry);   // fremde Unterordner (vault, files) zählen nicht
        }
        if (used + data.length > 32L * 1024 * 1024) throw new MailFailure("FILE_UNAVAILABLE");
        // Eigener Unterordner je Datei: die empfangende App sieht nur den bereinigten Namen
        // (vorher „mail-<uuid>-mail.eml“, Klaus 2026-11-09).
        File folder = new File(exports, "mail-" + UUID.randomUUID());
        if (!folder.mkdirs()) throw new MailFailure("FILE_UNAVAILABLE");
        File file = new File(folder, MailMime.filename(name));
        try (FileOutputStream output = new FileOutputStream(file)) { output.write(data); }
        return file;
    }
    private static long groesse(File entry) {
        if (entry.isFile()) return entry.length();
        long sum = 0; File[] inner = entry.listFiles();
        if (inner != null) for (File file : inner) if (file.isFile()) sum += file.length();
        return sum;
    }
    private static void entfernen(File entry) {
        File[] inner = entry.isDirectory() ? entry.listFiles() : null;
        if (inner != null) for (File file : inner) if (file.isFile()) file.delete();
        entry.delete();
    }

    @PluginMethod public void openAttachment(PluginCall call) {
        perform(call, () -> {
            JSONObject mail = recentMessage(call);
            int index = call.getData().optInt("index", -1);
            if (index < 0 || index >= mail.getJSONArray("attachments").length()) throw new MailFailure("INVALID_INPUT");
            JSONObject attachment = mail.getJSONArray("attachments").getJSONObject(index);
            byte[] data = android.util.Base64.decode(attachment.getString("data"), android.util.Base64.NO_WRAP);
            File file = staged(data, attachment.getString("name"));
            android.net.Uri uri = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", file);
            String name = attachment.getString("name");
            String extension = name.contains(".") ? name.substring(name.lastIndexOf('.') + 1).toLowerCase(java.util.Locale.ROOT) : "";
            String type = android.webkit.MimeTypeMap.getSingleton().getMimeTypeFromExtension(extension);
            Intent intent = new Intent(Intent.ACTION_VIEW).setDataAndType(uri, type == null ? "application/octet-stream" : type)
                .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            getActivity().runOnUiThread(() -> {
                try { getActivity().startActivity(Intent.createChooser(intent, attachment.optString("name"))); }
                catch (ActivityNotFoundException ignored) { /* The chooser displays missing compatible apps. */ }
            });
            return new JSONObject().put("ok", true);
        });
    }

    private static final String[][] WORDS = {
        {"Mailkonto verbinden", "E-Mail-Adresse", "Benutzername (leer = E-Mail-Adresse)", "Passwort für E-Mail-Programme", "Verbinden und prüfen", "Abbrechen", "Kontodaten bleiben verschlüsselt auf diesem Gerät. Telekom benötigt ein separates Passwort für E-Mail-Programme. Hetzner: Servernamen beim Anbieter prüfen.", "Anmeldung wird geprüft …", "Anmeldung fehlgeschlagen. E-Mail-Adresse, E-Mail-Passwort und Servernamen prüfen.", "TLS-Zertifikat konnte nicht bestätigt werden. Servernamen prüfen.", "Verbindung nicht möglich. Internet und Servernamen prüfen.", "Sichere Geräteablage nicht verfügbar. Es wurden keine Kontodaten ersetzt."},
        {"Connect mail account", "Email address", "Username (blank = email address)", "Password for email apps", "Connect and verify", "Cancel", "Credentials remain encrypted on this device. Telekom requires a separate email-app password. Hetzner: check server names with your provider.", "Checking login …", "Login failed. Check email address, email-app password and server names.", "Unable to verify TLS certificate. Check server names.", "Unable to connect. Check your internet connection and server names.", "Secure device storage unavailable. No existing account was replaced."},
        {"Подключить почту", "Адрес почты", "Имя пользователя (пусто = адрес почты)", "Пароль для почтовых программ", "Подключить и проверить", "Отмена", "Данные хранятся зашифрованными на устройстве. Для Telekom нужен отдельный пароль для почтовых программ. Серверы Hetzner уточните у провайдера.", "Проверка входа …", "Не удалось войти. Проверьте адрес, почтовый пароль и серверы.", "Не удалось проверить TLS-сертификат. Проверьте серверы.", "Нет подключения. Проверьте интернет и серверы.", "Защищённое хранилище недоступно. Существующие данные не заменены."},
        {"Połącz konto pocztowe", "Adres e-mail", "Użytkownik (puste = adres e-mail)", "Hasło dla programów pocztowych", "Połącz i sprawdź", "Anuluj", "Dane są szyfrowane na urządzeniu. Telekom wymaga osobnego hasła dla programów pocztowych. Serwery Hetzner sprawdź u dostawcy.", "Sprawdzanie logowania …", "Logowanie nieudane. Sprawdź adres, hasło pocztowe i serwery.", "Nie można potwierdzić certyfikatu TLS. Sprawdź serwery.", "Brak połączenia. Sprawdź internet i serwery.", "Bezpieczna pamięć niedostępna. Istniejące dane nie zostały zastąpione."}
    };
    private EditText field(LinearLayout parent, String label, int type) {
        TextView title = new TextView(parent.getContext()); title.setText(label); parent.addView(title);
        EditText input = new EditText(parent.getContext()); input.setSingleLine(true); input.setInputType(type);
        input.setImeOptions(EditorInfo.IME_FLAG_NO_PERSONALIZED_LEARNING); parent.addView(input);
        return input;
    }
    @PluginMethod public void addAccount(PluginCall call) {
        Activity activity = getActivity();
        activity.runOnUiThread(() -> {
            int language = ArraysIndex.language(call.getString("language", "de"));
            String[] t = WORDS[language];
            boolean dark = call.getBoolean("dark", false);
            ContextThemeWrapper context = new ContextThemeWrapper(activity, dark ?
                androidx.appcompat.R.style.Theme_AppCompat_Dialog_Alert : androidx.appcompat.R.style.Theme_AppCompat_Light_Dialog_Alert);
            LinearLayout form = new LinearLayout(context); form.setOrientation(LinearLayout.VERTICAL);
            int padding = Math.round(20 * activity.getResources().getDisplayMetrics().density);
            form.setPadding(padding, padding / 2, padding, padding / 2);
            Spinner provider = new Spinner(context);
            ArrayAdapter<String> choices = new ArrayAdapter<>(context, android.R.layout.simple_spinner_item, java.util.Arrays.stream(MailProvider.values()).map(preset -> preset.label).toArray(String[]::new));
            choices.setDropDownViewResource(android.R.layout.simple_spinner_dropdown_item); provider.setAdapter(choices); form.addView(provider);
            EditText email = field(form, t[1], InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_EMAIL_ADDRESS);
            EditText user = field(form, t[2], InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_EMAIL_ADDRESS);
            EditText password = field(form, t[3], InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_PASSWORD);
            EditText imap = field(form, "IMAP · TLS · 993", InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_URI);
            EditText smtp = field(form, "SMTP · TLS · 465", InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_URI);
            TextView help = new TextView(context); help.setText(t[6]); form.addView(help);
            TextView status = new TextView(context); status.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE); form.addView(status);
            ScrollView scroll = new ScrollView(context); scroll.setFillViewport(true); scroll.addView(form);
            AlertDialog dialog = new AlertDialog.Builder(context).setTitle(t[0]).setView(scroll)
                .setPositiveButton(t[4], null).setNegativeButton(t[5], null).create();
            AtomicBoolean finished = new AtomicBoolean(false), testing = new AtomicBoolean(false);
            java.util.function.Consumer<Boolean> formBusy = busy -> {
                provider.setEnabled(!busy);
                for(EditText input:new EditText[]{email,user,password})input.setEnabled(!busy);
                boolean editable=MailProvider.values()[provider.getSelectedItemPosition()].editable;
                imap.setEnabled(!busy&&editable);smtp.setEnabled(!busy&&editable);
            };
            dialog.setOnCancelListener(d -> { password.setText(""); synchronized (finished) { if (finished.compareAndSet(false, true)) call.reject("Account setup cancelled", "CANCELLED"); } });
            dialog.setOnDismissListener(d -> { password.setText(""); synchronized (finished) { if (finished.compareAndSet(false, true)) call.reject("Account setup cancelled", "CANCELLED"); } });
            dialog.setOnShowListener(d -> {
                // Klaus 19.11.2026: Telekom steht oben und ist beim Öffnen schon gewählt. Der Spinner meldet dann keinen Wechsel,
                // die Serverfelder blieben leer und jede Anmeldung scheiterte sofort. Darum den gewählten Anbieter gleich einmal anwenden.
                java.util.function.IntConsumer applyPreset = position -> {
                    password.setText("");user.setText("");status.setText("");
                    MailProvider preset=MailProvider.values()[position];boolean gmail=preset==MailProvider.GOOGLE;
                    for (EditText field : new EditText[] {email,user,password,imap,smtp}) showField(field, !gmail&&preset.ready());
                    showField(user,!gmail&&preset.ready()&&preset.customUser());
                    imap.setText(preset.imap);
                    smtp.setText(preset.smtp);
                    imap.setEnabled(preset.editable);smtp.setEnabled(preset.editable);
                    help.setText(preset.help(language));
                    dialog.getButton(AlertDialog.BUTTON_POSITIVE).setText(!preset.ready()?MailProvider.setupLabel(language):gmail?GOOGLE_SIGN_IN[language]:t[4]);
                };
                applyPreset.accept(Math.max(0, provider.getSelectedItemPosition()));
                provider.setOnItemSelectedListener(new android.widget.AdapterView.OnItemSelectedListener() {
                    public void onNothingSelected(android.widget.AdapterView<?> parent) { }
                    public void onItemSelected(android.widget.AdapterView<?> parent, View view, int position, long id) { applyPreset.accept(position); }
                });
                GradientDrawable background = new GradientDrawable(); background.setColor(Color.parseColor(dark ? "#171d25" : "#faf6f0"));
                background.setCornerRadius(18 * activity.getResources().getDisplayMetrics().density);
                if (dialog.getWindow() != null) dialog.getWindow().setBackgroundDrawable(background);
                dialog.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(v -> {
                    MailProvider preset=MailProvider.values()[provider.getSelectedItemPosition()];
                    if(!preset.ready()){
                        new AlertDialog.Builder(context).setTitle(preset.label).setMessage(MailProvider.microsoftPlan(language))
                            .setPositiveButton(android.R.string.ok,(info,which)->{}).show();
                        return;
                    }
                    if (!testing.compareAndSet(false, true)) return;
                    formBusy.accept(true);
                    if (preset==MailProvider.GOOGLE) {
                        status.setText(t[7]);dialog.getButton(AlertDialog.BUTTON_POSITIVE).setEnabled(false);
                        ((MainActivity)activity).google().consent(null, new GmailAuthorization.Callback() {
                            public void success(String selected) {
                                if (finished.get()) return;
                                try {
                                    JSONObject input = new JSONObject().put("provider", "gmail").put("authType", "oauth2")
                                        .put("email", selected).put("user", selected).put("imap", "imap.gmail.com").put("smtp", "smtp.gmail.com");
                                    verifySetup(call, new MailAccount(input), activity, dialog, status, t, language, testing, finished,()->formBusy.accept(false));
                                } catch (Exception error) { failure("GMAIL_AUTH_REQUIRED"); }
                            }
                            public void failure(String code) {
                                if (finished.get()) return;status.setText(googleError(code, language));
                                testing.set(false);formBusy.accept(false);dialog.getButton(AlertDialog.BUTTON_POSITIVE).setEnabled(true);
                            }
                        });
                        return;
                    }
                    JSONObject input = new JSONObject();
                    try {
                        input.put("provider", preset.id)
                            .put("email", email.getText().toString()).put("user", preset.customUser()?user.getText().toString():email.getText().toString())
                            .put("password", password.getText().toString()).put("imap", imap.getText().toString()).put("smtp", smtp.getText().toString());
                    } catch (Exception error) { testing.set(false);formBusy.accept(false);status.setText(MISSING[language]);return; }
                    status.setText(t[7]); dialog.getButton(AlertDialog.BUTTON_POSITIVE).setEnabled(false);
                    try { verifySetup(call, new MailAccount(input), activity, dialog, status, t, language, testing, finished,()->formBusy.accept(false)); }
                    catch (Exception error) { testing.set(false);formBusy.accept(false);status.setText(missing(email.getText().toString(),password.getText().toString(),imap.getText().toString(),smtp.getText().toString(),language));dialog.getButton(AlertDialog.BUTTON_POSITIVE).setEnabled(true); }
                });
            });
            dialog.show();
        });
    }
    private static final String[] MISSING = {"Bitte E-Mail-Adresse, Passwort und Servernamen vollständig eintragen.", "Please fill in email address, password and server names.", "Заполните адрес, пароль и серверы.", "Uzupełnij adres, hasło i serwery."};
    /** Sagt, welches Feld fehlt, statt „Anmeldung fehlgeschlagen“ – die App hat dann gar nicht beim Anbieter gefragt. */
    static String missing(String email, String password, String imap, String smtp, int language) {
        String[][] w = {{"Bitte die E-Mail-Adresse vollständig eintragen.", "Bitte das Passwort eintragen.", "Bitte die Servernamen eintragen (IMAP und SMTP).", "Eingaben bitte prüfen: die E-Mail-Adresse ist so nicht gültig."},
            {"Please enter the full email address.", "Please enter the password.", "Please enter the server names (IMAP and SMTP).", "Please check: the email address is not valid."},
            {"Введите полный адрес почты.", "Введите пароль.", "Введите серверы (IMAP и SMTP).", "Проверьте: адрес почты недействителен."},
            {"Wpisz pełny adres e-mail.", "Wpisz hasło.", "Wpisz serwery (IMAP i SMTP).", "Sprawdź: adres e-mail jest nieprawidłowy."}};
        String[] m = w[Math.max(0, Math.min(3, language))];
        if (email.trim().isEmpty()) return m[0];
        if (password.isEmpty()) return m[1];
        if (imap.trim().isEmpty() || smtp.trim().isEmpty()) return m[2];
        return m[3];
    }
    private static final String[] REPLY = {"Antwort des Servers: ", "Server reply: ", "Ответ сервера: ", "Odpowiedź serwera: "};
    /** Wortlaut des Servers bei abgelehnter Anmeldung (enthält nie das Passwort), gekürzt; sonst leer. */
    static String serverReply(Throwable error) {
        for (int i = 0; i < 15 && error != null; i++) {
            if (error instanceof AuthenticationFailedException && error.getMessage() != null) {
                String text = error.getMessage().replaceAll("[\\r\\n\\t]+", " ").trim();
                return text.length() > 160 ? text.substring(0, 160) + " …" : text;
            }
            error = error.getCause() != null ? error.getCause() : error instanceof MessagingException ? ((MessagingException) error).getNextException() : null;
        }
        return "";
    }
    private static final String[] RENEW_TITLE = {"Passwort erneuern", "Renew password", "Обновить пароль", "Odnów hasło"};
    /** Neues Passwort für ein vorhandenes Passwort-Konto: nur das Passwort wird abgefragt, geprüft und ersetzt (gleiche Kennung). */
    @PluginMethod public void renewPassword(PluginCall call) {
        Activity activity = getActivity();
        MailAccount existing; MailProvider preset;
        try {
            existing = engine.account(required(call, "account")); preset = MailProvider.find(existing.provider);
            if (!existing.authType.equals("password")) throw new MailFailure("INVALID_INPUT");
        } catch (Exception error) { call.reject(code(error), code(error)); return; }
        activity.runOnUiThread(() -> {
            int language = ArraysIndex.language(call.getString("language", "de"));
            String[] t = WORDS[language];
            boolean dark = call.getBoolean("dark", false);
            ContextThemeWrapper context = new ContextThemeWrapper(activity, dark ?
                androidx.appcompat.R.style.Theme_AppCompat_Dialog_Alert : androidx.appcompat.R.style.Theme_AppCompat_Light_Dialog_Alert);
            LinearLayout form = new LinearLayout(context); form.setOrientation(LinearLayout.VERTICAL);
            int padding = Math.round(20 * activity.getResources().getDisplayMetrics().density);
            form.setPadding(padding, padding / 2, padding, padding / 2);
            TextView address = new TextView(context); address.setText(existing.email); form.addView(address);
            EditText password = field(form, t[3], InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_PASSWORD);
            TextView help = new TextView(context); help.setText(preset.help(language)); form.addView(help);
            TextView status = new TextView(context); status.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE); form.addView(status);
            ScrollView scroll = new ScrollView(context); scroll.setFillViewport(true); scroll.addView(form);
            AlertDialog dialog = new AlertDialog.Builder(context).setTitle(RENEW_TITLE[language]).setView(scroll)
                .setPositiveButton(t[4], null).setNegativeButton(t[5], null).create();
            AtomicBoolean finished = new AtomicBoolean(false), testing = new AtomicBoolean(false);
            dialog.setOnCancelListener(d -> { password.setText(""); synchronized (finished) { if (finished.compareAndSet(false, true)) call.reject("Password renewal cancelled", "CANCELLED"); } });
            dialog.setOnDismissListener(d -> { password.setText(""); synchronized (finished) { if (finished.compareAndSet(false, true)) call.reject("Password renewal cancelled", "CANCELLED"); } });
            dialog.setOnShowListener(d -> {
                GradientDrawable background = new GradientDrawable(); background.setColor(Color.parseColor(dark ? "#171d25" : "#faf6f0"));
                background.setCornerRadius(18 * activity.getResources().getDisplayMetrics().density);
                if (dialog.getWindow() != null) dialog.getWindow().setBackgroundDrawable(background);
                dialog.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(v -> {
                    if (password.getText().length() == 0) { status.setText(missing(existing.email,"",existing.imap,existing.smtp,language)); return; }
                    if (!testing.compareAndSet(false, true)) return;
                    password.setEnabled(false);
                    try { verifySetup(call, engine.renewed(existing.id, password.getText().toString()), activity, dialog, status, t, language, testing, finished, () -> password.setEnabled(true), true); }
                    catch (Exception error) { testing.set(false); password.setEnabled(true); status.setText(t[8]); }
                });
            });
            dialog.show();
        });
    }
    private static final String[] GOOGLE_SIGN_IN = {"Mit Google anmelden", "Sign in with Google", "Войти через Google", "Zaloguj się przez Google"};
    private static String googleError(String code, int language) { return GmailMessages.error(code,language); }
    private static void showField(EditText field, boolean visible) {
        android.view.ViewGroup parent = (android.view.ViewGroup)field.getParent();int index = parent.indexOfChild(field);
        field.setVisibility(visible ? View.VISIBLE : View.GONE);
        if (index > 0) parent.getChildAt(index - 1).setVisibility(visible ? View.VISIBLE : View.GONE);
    }
    private void verifySetup(PluginCall call, MailAccount account, Activity activity, AlertDialog dialog, TextView status,
            String[] t, int language, AtomicBoolean testing, AtomicBoolean finished, Runnable restoreForm) {
        verifySetup(call, account, activity, dialog, status, t, language, testing, finished, restoreForm, false);
    }
    private void verifySetup(PluginCall call, MailAccount account, Activity activity, AlertDialog dialog, TextView status,
            String[] t, int language, AtomicBoolean testing, AtomicBoolean finished, Runnable restoreForm, boolean replace) {
        status.setText(t[7]);dialog.getButton(AlertDialog.BUTTON_POSITIVE).setEnabled(false);
        worker.execute(() -> {
            if(finished.get())return;
            try {
                engine.verify(account);
                JSONObject saved;
                synchronized (finished) {
                    if (finished.get()) return;
                    saved = replace ? engine.replaceAccount(account) : engine.saveAccount(account);finished.set(true);
                }
                backup();
                activity.runOnUiThread(() -> {
                    try { call.resolve(JSObject.fromJSONObject(saved)); }
                    catch (Exception error) { call.reject("Device storage unavailable", "VAULT_UNAVAILABLE"); }
                    dialog.dismiss();
                });
            } catch (Exception error) {
                String code = code(error), server = serverReply(error);
                activity.runOnUiThread(() -> {
                    if (finished.get()) return;
                    status.setText((code.startsWith("GMAIL_") ? googleError(code, language) : t[code.equals("TLS_FAILED") ? 9 : code.equals("VAULT_UNAVAILABLE") ? 11 : code.equals("AUTH_FAILED") || code.equals("INVALID_INPUT") ? 8 : 10])
                        + (server.isEmpty() ? "" : "\n" + REPLY[language] + server));
                    testing.set(false);restoreForm.run();dialog.getButton(AlertDialog.BUTTON_POSITIVE).setEnabled(true);
                });
            }
        });
    }
    @Override protected void handleOnDestroy() { worker.shutdownNow(); }
    private static final class ArraysIndex {
        static int language(String lang) { int index = java.util.Arrays.asList("de", "en", "ru", "pl").indexOf(lang); return Math.max(index, 0); }
    }
}
