export const onRequest: PagesFunction = async ({ request, next }) => {
  const url = new URL(request.url);
  if (request.method === 'GET' && !url.pathname.startsWith('/api/')) {
    const target = `https://crystalfield101.com/ai-meditation${url.pathname === '/' ? '/' : url.pathname}${url.search}`;
    return Response.redirect(target, 301);
  }
  return next();
};
