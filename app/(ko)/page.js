// 회사 홈(/)
import { SitePage } from '../../components/site-page';
import { pageMetadata } from '../../lib/site/meta';

export function generateMetadata() {
    return pageMetadata('home');
}

export default function Page() {
    return <SitePage page="home" />;
}
