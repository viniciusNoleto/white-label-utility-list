// "ListFlow" é a marca padrão documentada no README; troque via NEXT_PUBLIC_APP_NAME
// (lido em tempo de build — ver Dockerfile.deploy, build-arg).
export const BRAND_NAME = process.env.NEXT_PUBLIC_APP_NAME || 'ListFlow';

export const BRAND_DESCRIPTION = process.env.NEXT_PUBLIC_APP_DESCRIPTION || 'Configurable list management';
