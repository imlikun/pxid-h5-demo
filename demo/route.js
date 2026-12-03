(() => {
  'use strict';
  const routes = {
    discover: 'recommend.html', dicover: 'recommend.html', recommend: 'recommend.html',
    community: 'community.html', plaza: 'topics.html', topics: 'topics.html',
    featured: 'featured.html', topic: 'topic-detail.html', post: 'post-detail.html',
    article: 'article-detail.html', activity: 'activity.html', calendar: 'calendar.html',
    category: 'shop-category.html', shop: 'shop-list.html', product: 'shop-detail.html',
    search: 'search.html', publish: 'post-compose.html', templates: 'post-templates.html',
    // Flutter 全屏通道（ToFlutter_H5OpenFullscreen）传的是 /feed/:id，对到帖子详情
    feed: 'post-detail.html',
  };
  const [route, id] = location.hash.replace(/^#\/?/, '').split('/');
  const target = route === 'activity' && id ? 'activity-detail.html' : (routes[route] || routes.discover);
  const search = new URLSearchParams(location.search);
  if (id && ['topic', 'post', 'article', 'product', 'feed'].includes(route)) {
    try { search.set('id', decodeURIComponent(id)); } catch {}
  }
  const query = search.toString();
  location.replace(target + (query ? '?' + query : ''));
})();
