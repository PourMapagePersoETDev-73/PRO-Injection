export type SwActionKind =
  | 'launch'
  | 'open_file'
  | 'update_dimension'
  | 'create_assembly'
  | 'create_part';

export interface SwBridgePayload {
  action: SwActionKind;
  filePath?: string;
  dimensionName?: string;
  dimensionValueMm?: number;
  partType?: 'nozzle_body' | 'manifold_plate';
  nozzleLetter: 'A' | 'B' | 'C' | 'D';
  drops: 1 | 2 | 4 | 8;
  nozzleLengthMm: number;
  outerDiamMm: number;
  boreDiamMm: number;
  pitchXMm: number;
  pitchZMm: number;
  partOutputPath?: string;
}

export interface SwBridgeStatus {
  online: boolean;
  solidworksRunning?: boolean;
  version?: string;
  message: string;
}

export async function checkSolidWorksBridge(
  baseUrl = 'http://127.0.0.1:4848'
): Promise<SwBridgeStatus> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 1800);
  try {
    const res = await fetch(`${baseUrl.replace(/\/+$/, '')}/health`, {
      method: 'GET',
      signal: controller.signal,
    });
    if (!res.ok) {
      return {
        online: false,
        message: `Réponse HTTP ${res.status} de l'agent local.`,
      };
    }
    const data = (await res.json()) as {
      ok?: boolean;
      solidworksRunning?: boolean;
      version?: string;
    };
    return {
      online: Boolean(data.ok),
      solidworksRunning: Boolean(data.solidworksRunning),
      version: data.version,
      message: data.solidworksRunning
        ? `Agent connecté · SolidWorks actif (${data.version ?? 'COM'})`
        : 'Agent Windows connecté · Prêt à lancer SolidWorks',
    };
  } catch {
    return {
      online: false,
      message:
        'Agent local Windows non détecté sur 127.0.0.1:4848 (téléchargez le lanceur ci-dessous sur un PC équipé de SolidWorks).',
    };
  } finally {
    window.clearTimeout(timer);
  }
}

export async function executeSolidWorksBridgeAction(
  baseUrl: string,
  payload: SwBridgePayload
): Promise<{ ok: boolean; message: string; stlBase64?: string }> {
  const res = await fetch(`${baseUrl.replace(/\/+$/, '')}/action`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = (await res.json()) as {
    ok?: boolean;
    message?: string;
    stlBase64?: string;
  };
  return {
    ok: Boolean(data.ok),
    message: data.message ?? (data.ok ? 'Action exécutée dans SolidWorks.' : 'Erreur SolidWorks.'),
    stlBase64: data.stlBase64,
  };
}

export function generateSolidWorksVbaMacro(payload: SwBridgePayload): string {
  const safePath = (payload.filePath || 'C:\\HotRunner_CAO\\Buse_Serie_C.SLDPRT').replace(
    /"/g,
    ''
  );
  const safeDim = (payload.dimensionName || 'D1@Esquisse1').replace(/"/g, '');
  const dimMm = payload.dimensionValueMm ?? payload.nozzleLengthMm;

  const header = `' ============================================================================
' Macro SolidWorks VBA générée par HotRunner Modélisateur 3D
' Action : ${payload.action}
' Config : Série ${payload.nozzleLetter} | ${payload.drops} buse(s) | L=${payload.nozzleLengthMm} mm | Ø${payload.outerDiamMm}/${payload.boreDiamMm}
' ============================================================================
Option Explicit

Dim swApp As SldWorks.SldWorks
Dim swModel As SldWorks.ModelDoc2
Dim lErrors As Long
Dim lWarnings As Long

Sub main()
    Set swApp = Application.SldWorks
    swApp.Visible = True
`;

  if (payload.action === 'launch') {
    return `${header}    MsgBox "SolidWorks connecté à HotRunner Modélisateur 3D.", vbInformation, "Passerelle HotRunner"
End Sub
`;
  }

  if (payload.action === 'open_file') {
    const ext = safePath.toLowerCase().endsWith('.sldasm')
      ? 'swDocASSEMBLY'
      : safePath.toLowerCase().endsWith('.slddrw')
      ? 'swDocDRAWING'
      : 'swDocPART';
    return `${header}    ' Ouverture du document CAO ciblé
    Set swModel = swApp.OpenDoc6("${safePath}", ${ext}, swOpenDocOptions_Silent, "", lErrors, lWarnings)
    If swModel Is Nothing Then
        MsgBox "Impossible d'ouvrir : ${safePath} (Erreur " & lErrors & ")", vbExclamation
        Exit Sub
    End If
    swModel.ViewZoomtofit2
End Sub
`;
  }

  if (payload.action === 'update_dimension') {
    return `${header}    ' Ouverture si besoin puis modification de cote pilotée (en mètres dans l'API SW)
    Set swModel = swApp.ActiveDoc
    If swModel Is Nothing Then
        Set swModel = swApp.OpenDoc6("${safePath}", swDocPART, swOpenDocOptions_Silent, "", lErrors, lWarnings)
    End If
    If swModel Is Nothing Then
        MsgBox "Aucune pièce active trouvée.", vbExclamation
        Exit Sub
    End If

    Dim swDim As SldWorks.Dimension
    Set swDim = swModel.Parameter("${safeDim}")
    If Not swDim Is Nothing Then
        swDim.SystemValue = ${dimMm} / 1000# ' ${dimMm} mm
        swModel.EditRebuild3
        swModel.ViewZoomtofit2
    Else
        MsgBox "Cote introuvable : ${safeDim}", vbExclamation
    End If
End Sub
`;
  }

  if (payload.action === 'create_assembly') {
    const pxM = (payload.pitchXMm / 1000).toFixed(4);
    const pzM = (payload.pitchZMm / 1000).toFixed(4);
    return `${header}    ' Création automatique d'un assemblage Distributeur + ${payload.drops} Buse(s)
    Dim swAssy As SldWorks.AssemblyDoc
    Dim sTemplate As String
    sTemplate = swApp.GetUserPreferenceStringValue(swDefaultTemplateAssembly)
    Set swModel = swApp.NewDocument(sTemplate, 0, 0, 0)
    Set swAssy = swModel

    Dim swComp As SldWorks.Component2
    ' Remplacer le chemin par votre fichier bibliothèque HotRunner
    Set swComp = swAssy.AddComponent5("${safePath}", swAddComponentConfigOptions_CurrentSelectedConfig, "", False, "", 0, 0, 0)
    If Not swComp Is Nothing Then
        Dim xOff As Double, zOff As Double
        xOff = ${pxM} / 2#
        zOff = ${pzM} / 2#
        swAssy.AddComponent5 "${safePath}", swAddComponentConfigOptions_CurrentSelectedConfig, "", False, "", xOff, 0, zOff
        ${
          payload.drops >= 2
            ? `swAssy.AddComponent5 "${safePath}", swAddComponentConfigOptions_CurrentSelectedConfig, "", False, "", -xOff, 0, -zOff`
            : ''
        }
    End If
    swModel.EditRebuild3
    swModel.ViewZoomtofit2
End Sub
`;
  }

  // create_part: Draw nozzle body or manifold plate from scratch
  const rOutM = (payload.outerDiamMm / 2000).toFixed(5);
  const rBoreM = (payload.boreDiamMm / 2000).toFixed(5);
  const lenM = (payload.nozzleLengthMm / 1000).toFixed(4);
  if (payload.partType === 'manifold_plate') {
    const wM = ((payload.pitchXMm + 90) / 1000).toFixed(4);
    const dM = ((payload.pitchZMm + 80) / 1000).toFixed(4);
    return `${header}    ' Dessin automatique d'une plaque distributeur HotRunner (${payload.pitchXMm + 90} x ${payload.pitchZMm + 80} x 46 mm)
    Dim sTemplate As String
    sTemplate = swApp.GetUserPreferenceStringValue(swDefaultTemplatePart)
    Set swModel = swApp.NewDocument(sTemplate, 0, 0, 0)

    swModel.Extension.SelectByID2 "Plan de face", "PLANE", 0, 0, 0, False, 0, Nothing, 0
    swModel.SketchManager.InsertSketch True
    swModel.SketchManager.CreateCenterRectangle 0, 0, 0, ${wM} / 2#, ${dM} / 2#, 0
    swModel.SketchManager.InsertSketch True

    swModel.FeatureManager.FeatureExtrusion2 True, False, False, 0, 0, 0.046, 0.01, False, False, False, False, 0, 0, False, False, False, False, True, True, True, 0, 0, False
    swModel.ViewZoomtofit2
End Sub
`;
  }

  return `${header}    ' Dessin automatique d'un corps de buse Série ${payload.nozzleLetter} (Øe=${payload.outerDiamMm} / Øi=${payload.boreDiamMm} / L=${payload.nozzleLengthMm} mm)
    Dim sTemplate As String
    sTemplate = swApp.GetUserPreferenceStringValue(swDefaultTemplatePart)
    Set swModel = swApp.NewDocument(sTemplate, 0, 0, 0)

    swModel.Extension.SelectByID2 "Plan de face", "PLANE", 0, 0, 0, False, 0, Nothing, 0
    swModel.SketchManager.InsertSketch True
    swModel.SketchManager.CreateCircleByRadius 0, 0, 0, ${rOutM}
    swModel.SketchManager.CreateCircleByRadius 0, 0, 0, ${rBoreM}
    swModel.SketchManager.InsertSketch True

    swModel.FeatureManager.FeatureExtrusion2 True, False, False, 0, 0, ${lenM}, 0.01, False, False, False, False, 0, 0, False, False, False, False, True, True, True, 0, 0, False
    swModel.ViewZoomtofit2
End Sub
`;
}

export function generateSolidWorksPowerShellBridge(port = 4848): string {
  return `# ============================================================================
# HotRunner - Agent Passerelle Locale SolidWorks (COM Windows -> Web App)
# Exécution : clic droit -> Exécuter avec PowerShell (ou Lancer_Passerelle_SW.bat)
# Port local : http://127.0.0.1:${port}/
# ============================================================================
$ErrorActionPreference = "Stop"
$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://127.0.0.1:${port}/")
$listener.Start()

Write-Host "Passerelle SolidWorks HotRunner active sur http://127.0.0.1:${port}/" -ForegroundColor Cyan
Write-Host "Ne fermez pas cette fenêtre pendant l'utilisation du Modélisateur 3D." -ForegroundColor Gray

function Get-SwApp {
    try {
        return [Runtime.InteropServices.Marshal]::GetActiveObject("SldWorks.Application")
    } catch {
        $type = [Type]::GetTypeFromProgID("SldWorks.Application")
        if (-not $type) { throw "SolidWorks n'est pas installé sur ce poste Windows." }
        $app = [Activator]::CreateInstance($type)
        $app.Visible = $true
        return $app
    }
}

function Write-JsonResponse($ctx, $obj, $status = 200) {
    $ctx.Response.StatusCode = $status
    $ctx.Response.Headers.Add("Access-Control-Allow-Origin", "*")
    $ctx.Response.Headers.Add("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
    $ctx.Response.Headers.Add("Access-Control-Allow-Headers", "Content-Type")
    $ctx.Response.Headers.Add("Access-Control-Allow-Private-Network", "true")
    $ctx.Response.ContentType = "application/json; charset=utf-8"
    $json = ($obj | ConvertTo-Json -Depth 6 -Compress)
    $bytes = [Text.Encoding]::UTF8.GetBytes($json)
    $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length)
    $ctx.Response.Close()
}

while ($listener.IsListening) {
    $ctx = $listener.GetContext()
    $req = $ctx.Request
    if ($req.HttpMethod -eq "OPTIONS") {
        Write-JsonResponse $ctx @{ ok = $true }
        continue
    }

    if ($req.Url.AbsolutePath -eq "/health") {
        $running = $false
        $ver = ""
        try {
            $sw = [Runtime.InteropServices.Marshal]::GetActiveObject("SldWorks.Application")
            $running = $true
            $ver = $sw.RevisionNumber()
        } catch {}
        Write-JsonResponse $ctx @{ ok = $true; solidworksRunning = $running; version = $ver }
        continue
    }

    if ($req.Url.AbsolutePath -eq "/action" -and $req.HttpMethod -eq "POST") {
        try {
            $reader = New-Object IO.StreamReader($req.InputStream, $req.ContentEncoding)
            $body = $reader.ReadToEnd() | ConvertFrom-Json
            $sw = Get-SwApp
            $sw.Visible = $true
            $msg = "Action exécutée dans SolidWorks."

            switch ($body.action) {
                "launch" {
                    $msg = "SolidWorks lancé et prêt (révision " + $sw.RevisionNumber() + ")."
                }
                "open_file" {
                    $p = [string]$body.filePath
                    $docType = 1
                    if ($p -match "\\.sldasm$") { $docType = 2 }
                    elseif ($p -match "\\.slddrw$") { $docType = 3 }
                    $errs = 0; $warns = 0
                    $doc = $sw.OpenDoc6($p, $docType, 1, "", [ref]$errs, [ref]$warns)
                    if (-not $doc) { throw "Ouverture impossible : $p (code $errs)" }
                    $doc.ViewZoomtofit2()
                    $msg = "Fichier ouvert : $p"
                }
                "update_dimension" {
                    $doc = $sw.ActiveDoc
                    if (-not $doc -and $body.filePath) {
                        $errs = 0; $warns = 0
                        $doc = $sw.OpenDoc6([string]$body.filePath, 1, 1, "", [ref]$errs, [ref]$warns)
                    }
                    if (-not $doc) { throw "Aucun document SolidWorks actif." }
                    $dim = $doc.Parameter([string]$body.dimensionName)
                    if (-not $dim) { throw "Cote introuvable : $($body.dimensionName)" }
                    $dim.SystemValue = ([double]$body.dimensionValueMm) / 1000.0
                    $doc.EditRebuild3() | Out-Null
                    $doc.ViewZoomtofit2()
                    $msg = "Cote $($body.dimensionName) mise à jour à $($body.dimensionValueMm) mm."
                }
                "create_assembly" {
                    $tpl = $sw.GetUserPreferenceStringValue(10)
                    $doc = $sw.NewDocument($tpl, 0, 0, 0)
                    $msg = "Nouvel assemblage créé dans SolidWorks (prêt pour insertion composants)."
                }
                "create_part" {
                    $tpl = $sw.GetUserPreferenceStringValue(8)
                    $doc = $sw.NewDocument($tpl, 0, 0, 0)
                    $doc.Extension.SelectByID2("Plan de face", "PLANE", 0, 0, 0, $false, 0, $null, 0) | Out-Null
                    $doc.SketchManager.InsertSketch($true)
                    $rOut = ([double]$body.outerDiamMm) / 2000.0
                    $rIn = ([double]$body.boreDiamMm) / 2000.0
                    $len = ([double]$body.nozzleLengthMm) / 1000.0
                    $doc.SketchManager.CreateCircleByRadius(0, 0, 0, $rOut) | Out-Null
                    $doc.SketchManager.CreateCircleByRadius(0, 0, 0, $rIn) | Out-Null
                    $doc.SketchManager.InsertSketch($true)
                    $doc.FeatureManager.FeatureExtrusion2($true, $false, $false, 0, 0, $len, 0.01, $false, $false, $false, $false, 0, 0, $false, $false, $false, $false, $true, $true, $true, 0, 0, $false) | Out-Null
                    $doc.ViewZoomtofit2()
                    $msg = "Pièce corps de buse Ø$($body.outerDiamMm)/Ø$($body.boreDiamMm) L=$($body.nozzleLengthMm) mm dessinée dans SolidWorks."
                }
            }

            Write-JsonResponse $ctx @{ ok = $true; message = $msg }
        } catch {
            Write-JsonResponse $ctx @{ ok = $false; message = $_.Exception.Message } 500
        }
        continue
    }

    Write-JsonResponse $ctx @{ ok = $false; message = "Endpoint inconnu." } 404
}
`;
}

export function generateWindowsLauncherBat(): string {
  return `@echo off
title Passerelle SolidWorks - HotRunner
echo Demarrage de la passerelle locale SolidWorks (port 4848)...
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0HotRunner_SW_Bridge.ps1"
pause
`;
}
