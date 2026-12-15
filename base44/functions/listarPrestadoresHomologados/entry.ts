import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';
const CAMPOS_PUBLICOS = ['id','full_name','photo_url','cover_photo_url','occupation','tipo_pessoa','tem_ponto_fisico_em_trancoso','nome_fantasia','bio','experience_years','specialties','price_range','rates','availability','rating','total_reviews','verified','portfolio_images','payment_methods','cidades_atendimento','status_homologacao','created_date'];
function projecaoPublica(p){const o={};for(const c of CAMPOS_PUBLICOS)if(p[c]!==undefined)o[c]=p[c];o.location={city:p.location?.city||null,neighborhood:p.location?.neighborhood||null};return o;}
function elegivel(p){return p.status_homologacao==='homologado'&&p.apto_dispatch===true&&p.bloqueio_preventivo!==true&&p.availability!=='Indisponível';}

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const body = await req.json().catch(() => ({}));
    const { especialidade, cidade, provider_id, limite } = body || {};
    let providers = await base44.asServiceRole.entities.ServiceProvider.filter({ status_homologacao: 'homologado' });
    providers = (providers || []).filter(elegivel);
    if (provider_id) providers = providers.filter(p => p.id === provider_id);
    if (especialidade) providers = providers.filter(p => p.occupation === especialidade || (p.specialties || []).includes(especialidade));
    if (cidade) providers = providers.filter(p => (p.cidades_atendimento || []).includes(cidade) || p.location?.city === cidade);
    providers.sort((a,b)=>(b.rating||0)-(a.rating||0));
    const max = Math.min(Number(limite) || 200, 200);
    return Response.json({ providers: providers.slice(0,max).map(projecaoPublica) });
  } catch (error) {
    console.error('[listarPrestadoresHomologados]', error.message);
    return Response.json({ error: 'Erro ao listar prestadores.' }, { status: 500 });
  }
});
