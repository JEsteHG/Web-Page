// Infraestructura del sitio estático de DevSer en Azure Static Web Apps (plan Free).
// La crea infra/desplegar.ps1. El contenido lo sube GitHub Actions (.github/workflows/produccion.yml).

@description('Prefijo de los recursos: minúsculas y números, 3-12 caracteres.')
@minLength(3)
@maxLength(12)
param nombre string

@description('Entorno de GitHub que puede desplegar.')
param entorno string = 'produccion'

@description('Región donde se guarda la configuración del sitio. El contenido se sirve desde la red global de Azure.')
@allowed([ 'eastus2', 'centralus', 'westus2', 'westeurope', 'eastasia' ])
param location string = 'eastus2'

@description('Plan: Free (sin costo) o Standard (SLA 99,95 %, ~USD 9/mes).')
@allowed([ 'Free', 'Standard' ])
param sku string = 'Free'

@description('Repositorio como lo presenta el token OIDC de GitHub: propietario@id/repo@id.')
param repositorioGithub string

var etiquetas = {
  aplicacion: nombre
  entorno: entorno
}
// Rol integrado "Contributor", limitado al recurso del sitio: GitHub solo puede leer su token de despliegue.
var rolContribuidor = 'b24988ac-6180-42a0-ab88-20f7382dd24c'

resource sitio 'Microsoft.Web/staticSites@2023-12-01' = {
  name: 'swa-${nombre}'
  location: location
  tags: etiquetas
  sku: {
    name: sku
    tier: sku
  }
  properties: {
    stagingEnvironmentPolicy: 'Disabled'
    allowConfigFileUpdates: true
  }
}

resource identidadGithub 'Microsoft.ManagedIdentity/userAssignedIdentities@2023-01-31' = {
  name: 'id-${nombre}-github'
  location: location
  tags: etiquetas
}

resource federacionGithub 'Microsoft.ManagedIdentity/userAssignedIdentities/federatedIdentityCredentials@2023-01-31' = {
  parent: identidadGithub
  name: 'github-${entorno}'
  properties: {
    issuer: 'https://token.actions.githubusercontent.com'
    subject: 'repo:${repositorioGithub}:environment:${entorno}'
    audiences: [ 'api://AzureADTokenExchange' ]
  }
}

resource githubDespliegaSitio 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  scope: sitio
  name: guid(sitio.id, identidadGithub.id, rolContribuidor)
  properties: {
    principalId: identidadGithub.properties.principalId
    principalType: 'ServicePrincipal'
    roleDefinitionId: subscriptionResourceId('Microsoft.Authorization/roleDefinitions', rolContribuidor)
  }
}

output sitio string = sitio.name
output hostnamePorDefecto string = sitio.properties.defaultHostname
output githubClientId string = identidadGithub.properties.clientId
