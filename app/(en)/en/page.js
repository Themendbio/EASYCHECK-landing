// 회사 홈 영문(/en)
import { SitePage } from '../../../components/site-page';
import { pageMetadata } from '../../../lib/site/meta';

export function generateMetadata() {
    return pageMetadata('home', 'en');
}

export default function Page() {
    return <SitePage page="home" lang="en" />;
}
