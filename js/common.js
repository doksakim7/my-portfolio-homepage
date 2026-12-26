// 공통 기능: 사이트 내부 페이지로 이동할 때 본문을 책장처럼 넘기기
// (contact.js와 변수 이름이 겹치지 않게 함수 안에 묶음)
// <head>에서 defer 없이 실행: 본문이 처음 그려지기 전에 등장 효과를 걸기 위함
(() => {
    const STORAGE_KEY = 'page-turn';
    const FALLBACK_MS = 600;    // 애니메이션 종료 이벤트가 없을 때의 대체 시간
    const RECOVER_MS = 5000;    // 이동이 중단됐을 때 본문을 되돌리는 시간

    const root = document.documentElement;
    // 이 파일(js/common.js) 위치를 기준으로 전환 대상 문서의 주소를 계산
    // 배열에 적힌 순서가 페이지 순서 (앞 → 뒤 이동이 정방향)
    const siteRoot = new URL('../', document.currentScript.src);
    const pageOrder = [
        'index.html',
        'pages/about.html',
        'pages/projects.html',
        'pages/photography.html',
        'pages/contact.html',
    ].map((path) => new URL(path, siteRoot).pathname);

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    // idle일 때만 클릭을 접수
    // 출발 페이지: leaving(넘기는 중) → loading(이동 중), 도착 페이지: entering(펼치는 중) → idle
    let phase = 'idle';
    let main;           // 실행 시점에는 아직 없으므로 init()에서 찾기
    let stopWaiting = () => {};
    let recoverTimer;

    // 폴더 주소(/)는 index.html과 같은 문서로 취급
    function getPath(url) {
        return url.pathname.endsWith('/') ? `${url.pathname}index.html` : url.pathname;
    }

    // 쿼리·해시를 뺀 경로의 순서를 비교 (판단할 수 없으면 정방향)
    function getDirection(fromUrl, toUrl) {
        const from = pageOrder.indexOf(getPath(fromUrl));
        const to = pageOrder.indexOf(getPath(toUrl));

        return from !== -1 && to < from ? 'backward' : 'forward';
    }

    // 주소 저장소를 쓸 수 없는 환경이어도 이동은 되도록 감싸기
    // 다음 문서에 넘길 정보: 목적지와 이동 방향
    function saveTurn(target, direction) {
        try {
            sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ target, direction }));
        } catch (error) {
            // 저장 실패 시 다음 페이지의 등장 효과만 생략
        }
    }

    // 읽는 즉시 지워 다음 방문에 남지 않게 함
    function takeTurn() {
        try {
            const value = sessionStorage.getItem(STORAGE_KEY);
            sessionStorage.removeItem(STORAGE_KEY);
            return JSON.parse(value);
        } catch (error) {
            return null;
        }
    }

    // 본문 자체의 해당 애니메이션이 끝나거나 대체 시간이 지나면 한 번만 실행
    function waitForAnimation(name, done) {
        function finish() {
            cancel();
            done();
        }

        function handleEnd(event) {
            if (event.target === main && event.animationName === name) {
                finish();
            }
        }

        function cancel() {
            clearTimeout(timer);
            main.removeEventListener('animationend', handleEnd);
        }

        const timer = setTimeout(finish, FALLBACK_MS);
        main.addEventListener('animationend', handleEnd);

        return cancel;
    }

    // 긴 페이지에서도 지금 보이는 화면의 가운데를 기준으로 회전
    function startTurn(className) {
        const visibleCenter = window.innerHeight / 2 - main.getBoundingClientRect().top;

        main.style.setProperty('--page-origin-y', `${visibleCenter}px`);
        root.classList.add('page-turning');
        main.classList.add(className);
    }

    function resetTurn() {
        stopWaiting();
        clearTimeout(recoverTimer);
        phase = 'idle';
        root.classList.remove('page-turning', 'page-enter-forward', 'page-enter-backward');
        main.classList.remove('page-leave-forward', 'page-leave-backward');
        main.style.removeProperty('--page-origin-y');
    }

    // 전환 효과를 적용할 링크면 이동할 주소를, 아니면 null을 반환
    function getTurnUrl(event) {
        // 다른 코드가 취소한 클릭, 왼쪽 이외의 버튼, 보조키 클릭은 기본 동작 유지
        if (event.defaultPrevented || event.button !== 0
            || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) {
            return null;
        }

        const link = event.target.closest('a[href]');

        if (!link || link.hasAttribute('download')
            || (link.target && link.target !== '_self')) {
            return null;
        }

        const url = new URL(link.href);
        const current = new URL(window.location.href);

        // 외부 사이트, mailto, tel, 대상 목록에 없는 파일(사진 원본 등)은 제외
        if (url.protocol !== current.protocol || url.host !== current.host
            || !pageOrder.includes(getPath(url))) {
            return null;
        }

        return url;
    }

    // 현재 본문을 넘긴 뒤 접수한 주소로 한 번만 이동
    function leave(url) {
        resetTurn();
        phase = 'leaving';

        const direction = getDirection(new URL(window.location.href), url);
        const animation = `page-leave-${direction}`;
        startTurn(animation);

        stopWaiting = waitForAnimation(animation, () => {
            phase = 'loading';
            saveTurn(getPath(url) + url.search, direction);
            recoverTimer = setTimeout(() => {
                takeTurn();     // 중단된 이동의 정보는 버리기
                resetTurn();
            }, RECOVER_MS);
            window.location.assign(url.href);
        });
    }

    function handleClick(event) {
        const url = getTurnUrl(event);

        if (!url || reducedMotion.matches) {
            return;
        }

        const samePage = getPath(url) === getPath(new URL(window.location.href));

        // 같은 페이지의 앵커 이동은 항상 브라우저에 맡기기
        if (samePage && url.hash) {
            return;
        }

        // 전환 중의 추가 클릭은 저장하지 않고 무시
        if (phase !== 'idle') {
            event.preventDefault();
            return;
        }

        // 평소의 현재 페이지 링크는 기본 동작 유지
        if (samePage) {
            return;
        }

        event.preventDefault();
        leave(url);
    }

    // 전환 효과로 넘어왔으면 방향을, 아니면 null (새로고침·뒤로 가기는 제외)
    function getArrivalDirection() {
        const current = new URL(window.location.href);
        const turn = takeTurn();
        const navigation = performance.getEntriesByType('navigation')[0];

        if (!turn || turn.target !== getPath(current) + current.search
            || (navigation && navigation.type !== 'navigate')
            || reducedMotion.matches) {
            return null;
        }

        return turn.direction === 'backward' ? 'backward' : 'forward';
    }

    // 1) 즉시 실행: 본문이 그려지기 전에 <html>에 등장 클래스 붙이기
    const arrival = getArrivalDirection();

    if (arrival) {
        phase = 'entering';
        root.classList.add('page-turning', `page-enter-${arrival}`);
    }

    // 2) 본문이 만들어진 뒤: 종료 처리와 클릭 이벤트 연결
    function init() {
        main = document.querySelector('main');

        if (!main) {
            return;
        }

        if (arrival) {
            stopWaiting = waitForAnimation(`page-enter-${arrival}`, resetTurn);
        }

        document.addEventListener('click', handleClick);

        // 뒤로·앞으로 가기로 저장된 화면이 복원되면 전환 상태 지우기
        window.addEventListener('pageshow', (event) => {
            if (event.persisted) {
                takeTurn();
                resetTurn();
            }
        });
    }

    document.addEventListener('DOMContentLoaded', init);
})();
