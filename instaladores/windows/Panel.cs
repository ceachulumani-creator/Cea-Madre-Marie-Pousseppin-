using System;
using System.IO;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

internal sealed class Panel : Form {
#if DOCENTE
    const string Role = "docente";
#else
    const string Role = "director";
#endif
    const string Host = "panel-cea.invalid";
    readonly WebView2 browser = new WebView2();

    Panel() {
        Text = "CEA Madre Marie Poussepín";
        Icon = System.Drawing.Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        WindowState = FormWindowState.Maximized;
        browser.Dock = DockStyle.Fill;
        Controls.Add(browser);
        Shown += OpenPanel;
    }

    async void OpenPanel(object sender, EventArgs args) {
        try {
            string profile = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                "CEA Madre Marie Poussepin", "Datos", Role);
            var environment = await CoreWebView2Environment.CreateAsync(null, profile);
            await browser.EnsureCoreWebView2Async(environment);
            var core = browser.CoreWebView2;
            core.SetVirtualHostNameToFolderMapping(Host, Path.Combine(Application.StartupPath, "web"),
                CoreWebView2HostResourceAccessKind.DenyCors);
            core.Settings.AreHostObjectsAllowed = false;
            core.Navigate("https://" + Host + "/panel.html?rol=" + Role + "#admin");
        } catch (Exception error) {
            MessageBox.Show(this, "No se pudo abrir el panel. Comprueba que Microsoft Edge WebView2 Runtime esté instalado.\n\n" + error.Message,
                Text, MessageBoxButtons.OK, MessageBoxIcon.Error);
            Close();
        }
    }

    [STAThread] static void Main() {
        Application.EnableVisualStyles();
        Application.Run(new Panel());
    }
}
