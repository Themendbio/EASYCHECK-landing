// 공개 페이지와 같은 상단 메뉴·푸터를 이벤트 화면에서도 쓰도록, 납품 콘텐츠(EASYCHECK 페이지 기준)에서 문구·주소만 뽑는다.
import { getContent } from './content.js';

export function getChrome() {
    const c = getContent();
    const f = (key) => c.fields[key]?.value ?? '';
    const g = (key) => c.global[key]?.value ?? '';
    return {
        logo: f('easy.hdr.2'),
        logoWhite: f('easy.ft.7'),
        nav: [
            { href: '/#about', label: f('easy.hdr.3') },
            { href: '/cardios', label: f('easy.hdr.4') },
            { href: '/easycheck', label: f('easy.hdr.5'), on: true },
            { href: '/#research', label: f('easy.hdr.6') },
        ],
        contact: { href: `mailto:${g('email')}`, label: f('easy.hdr.9') },
        company: {
            name: f('easy.ft.1'),
            ceo: g('ceo'),
            bizno: g('bizno'),
            ecomno: g('ecomno'),
            contactTitle: f('easy.ft.2'),
            addr: g('addr'),
            email: g('email'),
        },
        disclaimer: f('easy.ft.8'),
        // 이벤트 화면은 같은 사이트 안이라 정책 주소를 상대 경로로 건다
        policy: [
            { href: '/policy/privacy', label: f('easy.ft.10') },
            { href: '/policy/account-deletion', label: f('easy.ft.12') },
        ],
        copyright: f('easy.ft.13'),
    };
}
