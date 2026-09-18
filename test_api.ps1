# Defina estas variáveis de ambiente antes de rodar o script — nunca cole
# token/URL/IDs reais diretamente neste arquivo (ele é versionado no git):
#   $env:CLINIC_API_BASE_URL = "https://SEU-PROJETO.supabase.co/functions/v1/agendamentos"
#   $env:CLINIC_API_TOKEN    = "seu-token-de-api"
#   $env:CLINIC_AGENDA_ID    = "uuid-da-agenda"
#   $env:CLINIC_LEAD_ID      = "uuid-de-um-lead-de-teste"
if (-not $env:CLINIC_API_BASE_URL -or -not $env:CLINIC_API_TOKEN -or -not $env:CLINIC_AGENDA_ID -or -not $env:CLINIC_LEAD_ID) {
    Write-Error "Defina CLINIC_API_BASE_URL, CLINIC_API_TOKEN, CLINIC_AGENDA_ID e CLINIC_LEAD_ID antes de rodar este script."
    exit 1
}

$baseUrl = $env:CLINIC_API_BASE_URL

$headers = @{
    "Authorization" = "Bearer $($env:CLINIC_API_TOKEN)"
    "Content-Type"  = "application/json"
}

$createBody = @{
    agenda_id          = $env:CLINIC_AGENDA_ID
    lead_id            = $env:CLINIC_LEAD_ID
    procedimento_nome  = "Limpeza de Pele"
    nome_lead          = "Maria Silva"
    whatsapp_lead      = "5511999998888"
    data               = "2026-09-15"
    hora               = "14:00"
} | ConvertTo-Json

Write-Output "--- TEST 1: POST /agendamentos ---"
$res1 = Invoke-RestMethod -Uri $baseUrl -Method Post -Headers $headers -Body $createBody
$res1 | ConvertTo-Json -Depth 5

$agendamentoId = $res1.agendamento.id

Write-Output "`n--- TEST 2: Conflict / HORARIO_OCUPADO ---"
try {
    $res2 = Invoke-RestMethod -Uri $baseUrl -Method Post -Headers $headers -Body $createBody
    $res2 | ConvertTo-Json -Depth 5
} catch {
    $_.Exception.Response
}

Write-Output "`n--- TEST 3: PUT /agendamentos/:id (Reagendar para 15:00) ---"
$reagendarBody = @{
    agenda_id = $env:CLINIC_AGENDA_ID
    data      = "2026-09-15"
    hora      = "15:00"
} | ConvertTo-Json

$res3 = Invoke-RestMethod -Uri "$baseUrl/$agendamentoId" -Method Put -Headers $headers -Body $reagendarBody
$res3 | ConvertTo-Json -Depth 5

Write-Output "`n--- TEST 4: DELETE /agendamentos/:id (Cancelar) ---"
$cancelarBody = @{
    agenda_id = $env:CLINIC_AGENDA_ID
} | ConvertTo-Json

$res4 = Invoke-RestMethod -Uri "$baseUrl/$agendamentoId" -Method Delete -Headers $headers -Body $cancelarBody
$res4 | ConvertTo-Json -Depth 5

Write-Output "`n--- TEST 5: Cancelar novamente (AGENDAMENTO_JA_CANCELADO) ---"
try {
    Invoke-RestMethod -Uri "$baseUrl/$agendamentoId" -Method Delete -Headers $headers -Body $cancelarBody
} catch {
    $streamReader = [System.IO.StreamReader]::new($_.Exception.Response.GetResponseStream())
    $streamReader.ReadToEnd()
}

Write-Output "`n--- TEST 6: Reagendar cancelado (AGENDAMENTO_CANCELADO_NAO_REAGENDAVEL) ---"
try {
    Invoke-RestMethod -Uri "$baseUrl/$agendamentoId" -Method Put -Headers $headers -Body $reagendarBody
} catch {
    $streamReader = [System.IO.StreamReader]::new($_.Exception.Response.GetResponseStream())
    $streamReader.ReadToEnd()
}
