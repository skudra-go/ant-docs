import Page from '@theme-original/SearchPage';
import noIndex from '@site/src/components/noIndex';

// The search plugin marks its page with a robots meta under `property`, which
// search engines ignore, so results pages could be indexed. This adds the tag
// they read.
export default noIndex(Page);
