(() => {
  'use strict';
  const routes = {
    discover: 'recommend.html', dicover: 'recommend.html', recommend: 'recommend.html',
    community: 'community.html', plaza: 'topics.html', topics: 'topics.html',
    featured: 'featured.html', topic: 'topic-detail.html', post: 'post-detail.html',
    article: 'article-detail.html', activity: 'activity.html', 'activity-center': 'activity.html', calendar: 'calendar.html',
    category: 'shop-category.html', shop: 'shop-list.html', product: 'shop-detail.html',
    search: 'search.html', publish: 'post-compose.html', templates: 'post-templates.html',
    // Flutter 全屏通道（ToFlutter_H5OpenFullscreen）传的是 /feed/:id，对到帖子详情
    feed: 'post-detail.html',
  };
  const fragment = location.hash.replace(/^#\/?/, '');
  const queryStart = fragment.indexOf('?');
  const fragmentPath = queryStart < 0 ? fragment : fragment.slice(0, queryStart);
  const [route, id] = fragmentPath.split('/');
  const target = route === 'activity' && id ? 'activity-detail.html' : (Object.hasOwn(routes, route) ? routes[route] : routes.discover);
  const search = new URLSearchParams(location.search);
  if (queryStart >= 0) new URLSearchParams(fragment.slice(queryStart + 1)).forEach((value, key) => search.set(key, value));
  if (id && ['topic', 'post', 'article', 'product', 'feed', 'activity'].includes(route)) {
    try { search.set('id', decodeURIComponent(id)); } catch {}
  }
  const query = search.toString();
  location.replace(target + (query ? '?' + query : ''));
})();
