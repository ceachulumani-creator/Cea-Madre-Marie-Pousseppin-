"""Build both per-user Windows installers. Run with Python 3 on Windows."""
from pathlib import Path
import hashlib
import json
import os
import re
import subprocess
import tempfile
import urllib.request
import uuid
import xml.etree.ElementTree as ET
import zipfile

ROOT = Path(__file__).resolve().parents[2]
TOOLS = Path(tempfile.gettempdir()) / "cea-msi-tools"
VERSION = "1.0.7"
E = ET.SubElement


def package(name, version):
    folder = TOOLS / name / version
    if not folder.is_dir():
        url = f"https://api.nuget.org/v3-flatcontainer/{name}/{version}/{name}.{version}.nupkg"
        archive, _ = urllib.request.urlretrieve(url)
        with zipfile.ZipFile(archive) as source:
            source.extractall(folder)
    return folder


def build(role, work, sdk, wix):
    name = f"CEA Madre Marie Poussepín - {role.title()}"
    exe = work / "Panel.exe"
    core = sdk / "lib/net462/Microsoft.Web.WebView2.Core.dll"
    forms = core.with_name("Microsoft.Web.WebView2.WinForms.dll")
    compiler = Path(os.environ["WINDIR"]) / "Microsoft.NET/Framework/v4.0.30319/csc.exe"
    subprocess.run([compiler, "/nologo", "/target:winexe", "/platform:x86", "/define:" + role.upper(),
                    "/win32icon:" + str(ROOT / "panel-cea.ico"), "/out:" + str(exe),
                    "/r:" + str(core), "/r:" + str(forms), "/r:System.Windows.Forms.dll",
                    "/r:System.Drawing.dll", str(Path(__file__).with_name("Panel.cs"))], check=True)
    def guid(key):
        return str(uuid.uuid5(uuid.NAMESPACE_URL, "cea/panel/windows/" + role + "/" + key))
    xml = ET.Element("Wix", xmlns="http://schemas.microsoft.com/wix/2006/wi")
    product = E(xml, "Product", Id=guid(VERSION), Name=name, Language="3082", Codepage="1252",
                Version=VERSION, Manufacturer="CEA Madre Marie Poussepín", UpgradeCode=guid("upgrade"))
    E(product, "Package", InstallerVersion="500", Compressed="yes", InstallScope="perUser")
    E(product, "MajorUpgrade", DowngradeErrorMessage="Ya hay una versión más reciente instalada.")
    E(product, "MediaTemplate", EmbedCab="yes", CompressionLevel="high")
    root = E(product, "Directory", Id="TARGETDIR", Name="SourceDir")
    menu = E(root, "Directory", Id="ProgramMenuFolder")
    E(root, "Directory", Id="DesktopFolder")
    local = E(root, "Directory", Id="LocalAppDataFolder")
    base = E(local, "Directory", Id="PublisherDir", Name="CEA Madre Marie Poussepin")
    app = E(base, "Directory", Id="AppDir", Name=role.title())
    web = E(app, "Directory", Id="WebDir", Name="web")
    vendor = E(web, "Directory", Id="VendorDir", Name="vendor")
    feature = E(product, "Feature", Id="Panel", Title=name, Level="1")

    def add(folder, path):
        key = folder.get("Id") + "/" + path.name
        ident = "F" + hashlib.sha256(key.encode()).hexdigest()[:20]
        component = E(folder, "Component", Id=ident, Guid=guid(key))
        E(component, "File", Id=ident+"File", Source=str(path))
        E(component, "RegistryValue", Root="HKCU", Key=r"Software\CEA\Panel" + "\\" + role,
          Name=ident, Type="integer", Value="1", KeyPath="yes")
        E(feature, "ComponentRef", Id=ident)
        if path == exe:
            for directory in [menu.get("Id"), "DesktopFolder"]:
                E(component, "Shortcut", Id="Launch"+directory, Directory=directory,
                  Name=name, Target="[AppDir]Panel.exe", WorkingDirectory="AppDir",
                  Icon="CeaIcon")
    for path in [exe, core, forms, sdk / "runtimes/win-x86/native/WebView2Loader.dll"]:
        add(app, path)
    # The offline shell is the source of truth for the academic panel's assets.
    sw = (ROOT / "panel-sw.js").read_text(encoding="utf8")
    assets = {p.split("?")[0] for p in json.loads(re.search(r"const assets=(\[.*?\]);", sw, re.S)[1])}
    assets.update(["panel-sw.js", "logo cea madre marie poussepin.png", "video3.webp",
                   "FOTOGRAFIA DEL CEA .jpeg", "FOTOGRAFIA DE SISTEMAS.jpg",
                   "vendor/jspdf-autotable-5.0.2.min.js", "vendor/perfect-freehand-LICENSE.txt"])
    for asset in sorted(assets):
        add(vendor if asset.startswith("vendor/") else web, ROOT / asset)
    E(product, "Icon", Id="CeaIcon", SourceFile=str(ROOT / "panel-cea.ico"))
    E(product, "Property", Id="ARPPRODUCTICON", Value="CeaIcon")
    # Native installation, progress and maintenance screens. Skip the stock license screen.
    E(product, "UIRef", Id="WixUI_InstallDir")
    E(product, "Property", Id="WIXUI_INSTALLDIR", Value="AppDir")
    ui = E(product, "UI")
    E(ui, "Publish", Dialog="WelcomeDlg", Control="Next", Event="NewDialog",
      Value="VerifyReadyDlg", Order="10").text="NOT Installed"
    E(ui, "Publish", Dialog="VerifyReadyDlg", Control="Back", Event="NewDialog",
      Value="WelcomeDlg", Order="10").text="NOT Installed"
    wxs = work / "panel.wxs"
    ET.ElementTree(xml).write(wxs, encoding="utf-8", xml_declaration=True)
    subprocess.run([wix/"candle.exe", "-nologo", wxs], cwd=work, check=True)
    subprocess.run([wix/"light.exe", "-nologo", "-sice:ICE64", "-sval", "-spdb", "-ext",
                    wix/"WixUIExtension.dll", "-cultures:es-es", "-out",
                    ROOT/f"instaladores/CEA-{role}.msi", work/"panel.wixobj"], cwd=work, check=True)


if __name__ == "__main__":
    sdk = package("microsoft.web.webview2", "1.0.2903.40")
    wix = package("wixsharp.wix.bin", "3.14.1") / "tools/bin"
    for role in ("docente", "director"):
        with tempfile.TemporaryDirectory() as folder:
            build(role, Path(folder), sdk, wix)
