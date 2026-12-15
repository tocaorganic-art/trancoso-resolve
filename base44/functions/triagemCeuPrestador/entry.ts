import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';

const SENSIVEIS = ['cpf','rg','data_nascimento','nascimento','nome_mae','documento','documentos','comprovante','comprovantes','comprovantes_urls','verification_document_url','phone','telefone','email','whatsapp'];
Deno.serve(async (req) => {
  try {
    const segredo = Deno.env.get('TRIAGEM_CEU_SECRET');
    if (!segredo) return Response.json({ error: 'Triagem não configurada.' }, { status: 503 });
    if (req.headers.get('x-triagem-secret') !== segredo) return Response.json({ error: 'Forbidden' }, { status: 403 });
    const body = await req.json();
    const proibidos = Object.keys(body || {}).filter(k => SENSIVEIS.includes(k.toLowerCase()));
    if (proibidos.length) return Response.json({ error: 'Payload com dado sensível rejeitado. Use fluxo privado autenticado.' }, { status: 400 });
    const { provider_id, full_name, occupation, cidades_atendimento, specialties, bio } = body || {};
    if (!full_name || !occupation) return Response.json({ error: 'full_name e occupation são obrigatórios.' }, { status: 400 });
    const base44 = createClientFromRequest(req);
    const dados = { full_name, occupation, cidades_atendimento: cidades_atendimento || [], specialties: specialties || [], bio: bio || '',
      etapa_verificacao: 'dados_basicos', status_homologacao: 'pendente_documentos', apto_dispatch: false, bloqueio_preventivo: false, verified: false, status_verificacao: 'pendente' };
    const provider = provider_id
      ? await base44.asServiceRole.entities.ServiceProvider.update(provider_id, dados)
      : await base44.asServiceRole.entities.ServiceProvider.create(dados);
    return Response.json({ id: provider.id || provider_id, status: 'pendente_documentos', proxima_etapa: 'documentacao_antecedentes' });
  } catch (error) {
    console.error('[triagemCeuPrestador]', error.message);
    return Response.json({ error: 'Erro na triagem.' }, { status: 500 });
  }
});
