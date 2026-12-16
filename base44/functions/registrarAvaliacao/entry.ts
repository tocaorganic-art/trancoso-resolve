import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';

const TAGS_CRITICAS = ['critica','crítica','inseguro','fraude','assedio','assédio','violencia','violência','nao_compareceu','não compareceu'];
Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Faça login para avaliar.' }, { status: 401 });
    const { request_id, provider_id, rating, comment, tags, photos, description } = await req.json();
    if (!request_id || !provider_id || !rating) return Response.json({ error: 'request_id, provider_id e rating são obrigatórios.' }, { status: 400 });
    const review = await base44.asServiceRole.entities.ServiceReview.create({
      request_id, provider_id, rating, comment: comment || '', tags: tags || [], photos: photos || [],
      description: description || '', reviewer_name: user.full_name || user.email, status: 'published',
    });
    const critica = Number(rating) <= 2 || (tags || []).some(t => TAGS_CRITICAS.includes(String(t).toLowerCase()));
    if (critica) {
      const agora = new Date().toISOString();
      await base44.asServiceRole.entities.ServiceProvider.update(provider_id, {
        bloqueio_preventivo: true, status_homologacao: 'bloqueado_reavaliacao', apto_dispatch: false,
      });
      await base44.asServiceRole.entities.ServiceProviderVerificationInternal.create({
        provider_id, motivo_bloqueio: 'Avaliação crítica registrada.',
        observacoes_internas: `Avaliação ${review.id} nota ${rating}. Reavaliar antes de liberar dispatch.`,
        revisado_por: 'sistema', revisado_em: agora,
      });
    }
    return Response.json({ ok: true, review_id: review.id, bloqueio_preventivo: critica });
  } catch (error) {
    console.error('[registrarAvaliacao]', error.message);
    return Response.json({ error: 'Erro ao registrar avaliação.' }, { status: 500 });
  }
});
