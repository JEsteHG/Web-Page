<#
Crea o actualiza el sitio de DevSer en Azure Static Web Apps. Se puede correr varias veces.
Requiere Azure CLI con sesión iniciada (az login). No crea ni imprime secretos:
GitHub Actions entra con OIDC y lee el token de despliegue solo mientras corre.

Uso:
  powershell -ExecutionPolicy Bypass -File .\infra\desplegar.ps1
  powershell -ExecutionPolicy Bypass -File .\infra\desplegar.ps1 -Dominio devser.com.co
#>
param(
    [string]$Region = 'eastus2',
    [string]$GrupoRecursos = '',
    [string]$ArchivoParametros = (Join-Path $PSScriptRoot 'parametros.json'),
    [string]$Dominio = ''
)

$ErrorActionPreference = 'Stop'

function Invoke-Az {
    $salida = & az @args
    if ($LASTEXITCODE -ne 0) { throw "Falló: az $($args -join ' ')" }
    return $salida
}

function Test-Cname([string]$Nombre, [string]$Destino) {
    try {
        $r = Resolve-DnsName -Name $Nombre -Type CNAME -Server 1.1.1.1 -DnsOnly -ErrorAction Stop
        return [bool]($r | Where-Object { $_.NameHost -eq $Destino })
    }
    catch { return $false }
}

if (-not (Get-Command az -ErrorAction SilentlyContinue)) {
    $rutaAz = 'C:\Program Files\Microsoft SDKs\Azure\CLI2\wbin'
    if (Test-Path $rutaAz) { $env:Path = "$rutaAz;$env:Path" } else { throw 'No se encontró Azure CLI (az).' }
}

$parametrosArchivo = (Get-Content $ArchivoParametros -Raw -Encoding UTF8 | ConvertFrom-Json).parameters
$nombre = $parametrosArchivo.nombre.value
$entorno = $parametrosArchivo.entorno.value
if (-not $GrupoRecursos) { $GrupoRecursos = "rg-$nombre-$entorno" }

& az account show --output none 2>$null
if ($LASTEXITCODE -ne 0) { throw 'No hay sesión de Azure: corre az login y vuelve a ejecutar el script.' }
$cuenta = Invoke-Az account show --query '{sub:id, tenant:tenantId, nombre:name}' -o json | ConvertFrom-Json
Write-Host "Suscripción: $($cuenta.nombre)"

Write-Host "Grupo de recursos $GrupoRecursos en $Region"
Invoke-Az group create --name $GrupoRecursos --location $Region --tags aplicacion=$nombre entorno=$entorno --output none

Write-Host 'Desplegando main.bicep (tarda 1-3 minutos)...'
$salidas = Invoke-Az deployment group create --resource-group $GrupoRecursos --name "$nombre-$(Get-Date -Format yyyyMMddHHmm)" `
    --template-file (Join-Path $PSScriptRoot 'main.bicep') --parameters "@$ArchivoParametros" --parameters location=$Region `
    --query properties.outputs -o json | ConvertFrom-Json

$sitio = $salidas.sitio.value
$hostDefecto = $salidas.hostnamePorDefecto.value

Write-Host ''
Write-Host "Variables para GitHub (Settings > Environments > $entorno > Environment variables):"
Write-Host "  AZURE_CLIENT_ID       $($salidas.githubClientId.value)"
Write-Host "  AZURE_TENANT_ID       $($cuenta.tenant)"
Write-Host "  AZURE_SUBSCRIPTION_ID $($cuenta.sub)"
Write-Host "  AZURE_RG              $GrupoRecursos"
Write-Host "  AZURE_SWA             $sitio"
Write-Host ''
Write-Host "Sitio: https://$hostDefecto"

if ($Dominio) {
    $www = "www.$Dominio"
    Write-Host ''
    Write-Host "Dominio $Dominio"

    # Dominio raíz: se valida con un registro TXT.
    $ErrorActionPreference = 'Continue'
    $raiz = & az staticwebapp hostname show -n $sitio -g $GrupoRecursos --hostname $Dominio -o json 2>$null | ConvertFrom-Json
    $ErrorActionPreference = 'Stop'
    if (-not $raiz) {
        Invoke-Az staticwebapp hostname set -n $sitio -g $GrupoRecursos --hostname $Dominio --validation-method dns-txt-token --no-wait --output none
        for ($i = 1; $i -le 12 -and -not ($raiz.validationToken -or $raiz.status -eq 'Ready'); $i++) {
            Start-Sleep -Seconds 10
            $raiz = Invoke-Az staticwebapp hostname show -n $sitio -g $GrupoRecursos --hostname $Dominio -o json | ConvertFrom-Json
        }
    }

    $wwwListo = Test-Cname $www $hostDefecto
    if ($wwwListo) {
        Invoke-Az staticwebapp hostname set -n $sitio -g $GrupoRecursos --hostname $www --output none
    }

    Write-Host ''
    Write-Host 'Registros DNS en Cloudflare (Proxy desactivado: nube gris, "Solo DNS"):'
    Write-Host "  CNAME  @    -> $hostDefecto"
    Write-Host "  CNAME  www  -> $hostDefecto"
    if ($raiz.status -eq 'Ready') {
        Write-Host "  $Dominio ya está validado."
    }
    elseif ($raiz.validationToken) {
        Write-Host "  TXT    @    -> $($raiz.validationToken)"
    }
    else {
        Write-Host '  El token TXT aún no está listo: vuelve a correr el script en unos minutos.'
    }
    if (-not $wwwListo) {
        Write-Host ''
        Write-Host "  $www se agrega cuando su CNAME exista: crea los registros y vuelve a correr el script con -Dominio $Dominio."
    }
}
