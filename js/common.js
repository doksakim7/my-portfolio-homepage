// 공통 기능: 사이트 내부 페이지로 이동할 때 본문을 책장처럼 넘기기
// (contact.js와 변수 이름이 겹치지 않게 함수 안에 묶음)
// 맨 아래에서 다시 아래로 → 다음 페이지, 맨 위에서 다시 위로 → 이전 페이지(맨 아래 도착)
// <head>에서 defer 없이 실행: 본문이 처음 그려지기 전에 등장 효과를 걸기 위함
(() => {
    const STORAGE_KEY = 'page-turn';
    const FALLBACK_MS = 600;    // 애니메이션 종료 이벤트가 없을 때의 대체 시간
    const RECOVER_MS = 5000;    // 이동이 중단됐을 때 본문을 되돌리는 시간
    const WHEEL_GAP_MS = 250;   // 이만큼 휠 입력이 끊겨야 새 스크롤 동작 (관성은 이어짐)
    const WHEEL_DISTANCE = 150; // 진행 막대가 다 차는 휠 이동량(px)
    const PROGRESS_HOLD_MS = 1500;  // 이 시간 동안 입력이 없으면 막대 비우기
    const SWIPE_DISTANCE = 60;  // 페이지를 넘기는 최소 쓸기 거리(px)
    const REST_MS = 100;        // 문서 끝에 닿고 이 시간이 지난 뒤의 동작만 인정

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
    let main = null;    // 실행 시점에는 아직 없으므로 getMain()으로 찾기
    let waiting = null; // 끝나기를 기다리는 애니메이션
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
    // 다음 문서에 넘길 정보: 목적지, 이동 방향, 맨 아래 도착 여부
    function saveTurn(url, direction, atBottom) {
        try {
            const target = getPath(url) + url.search;
            sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ target, direction, atBottom }));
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

    function getMain() {
        main = main || document.querySelector('main');
        return main;
    }

    // 종료 이벤트와 대체 타이머 중 먼저 온 쪽이 한 번만 실행
    function finishWaiting() {
        if (!waiting) {
            return;
        }

        const { done, timer } = waiting;
        clearTimeout(timer);
        waiting = null;
        done();
    }

    function startFallback() {
        if (waiting && !waiting.timer) {
            waiting.timer = setTimeout(finishWaiting, FALLBACK_MS);
        }
    }

    function isWaitedEvent(event) {
        return waiting && event.target === getMain() && event.animationName === waiting.name;
    }

    // 본문이 지금 그 애니메이션을 실행 중이거나 시작을 앞두고 있는지
    function isAnimating(name) {
        return getMain().getAnimations().some(
            (animation) => animation.animationName === name && animation.playState !== 'finished',
        );
    }

    // 등장 효과가 이미 끝났거나 걸리지 않았으면 바로 잠금 해제, 실행 중이면 안전장치 시작
    function checkEntering() {
        // waiting이 없으면 맨 아래로 옮기기 전이므로 계속 대기
        if (phase !== 'entering' || !waiting || !getMain()) {
            return;
        }

        if (isAnimating(waiting.name)) {
            startFallback();
        } else {
            finishWaiting();
        }
    }

    // 긴 페이지에서도 지금 보이는 화면의 가운데를 기준으로 회전
    function setTurnOrigin() {
        const visibleCenter = window.innerHeight / 2 - getMain().getBoundingClientRect().top;

        main.style.setProperty('--page-origin-y', `${visibleCenter}px`);
    }

    function startTurn(className) {
        setTurnOrigin();
        root.classList.add('page-turning');
        main.classList.add(className);
    }

    function resetTurn() {
        if (waiting) {
            clearTimeout(waiting.timer);
            waiting = null;
        }
        clearTimeout(recoverTimer);
        phase = 'idle';
        root.classList.remove(
            'page-turning', 'page-waiting', 'page-enter-forward', 'page-enter-backward',
        );
        if (getMain()) {
            main.classList.remove('page-leave-forward', 'page-leave-backward');
            main.style.removeProperty('--page-origin-y');
        }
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

    // 실제 문서 이동은 여기 한 곳에서만 실행
    function go(url) {
        phase = 'loading';
        recoverTimer = setTimeout(() => {
            takeTurn();     // 중단된 이동의 정보는 버리기
            resetTurn();
        }, RECOVER_MS);
        window.location.assign(url.href);
    }

    // 현재 본문을 넘긴 뒤 접수한 주소로 한 번만 이동 (메뉴 클릭·스크롤 공용)
    function leave(url, atBottom = false) {
        resetTurn();

        const direction = getDirection(new URL(window.location.href), url);

        if (reducedMotion.matches) {
            saveTurn(url, direction, atBottom);     // 도착 위치는 그대로 전달
            go(url);                                // 회전 없이 바로 이동
            return;
        }

        phase = 'leaving';

        const animation = `page-leave-${direction}`;
        startTurn(animation);

        const done = () => {
            saveTurn(url, direction, atBottom);
            go(url);
        };

        waiting = { name: animation, done };
        startFallback();
    }

    function handleClick(event) {
        const url = getTurnUrl(event);

        if (!url) {
            return;
        }

        const samePage = getPath(url) === getPath(new URL(window.location.href));

        // 같은 페이지의 앵커 이동은 항상 브라우저에 맡기기
        if (samePage && url.hash) {
            return;
        }

        // 초기화가 늦어 등장 종료를 아직 처리하지 못했다면 여기서 확인
        checkEntering();

        // 전환 중의 추가 클릭은 저장하지 않고 무시
        if (phase !== 'idle') {
            event.preventDefault();
            return;
        }

        // 현재 페이지 링크, 모션 감소 설정, 본문이 아직 없는 경우는 기본 동작 유지
        if (samePage || reducedMotion.matches || !getMain()) {
            return;
        }

        event.preventDefault();
        leave(url);
    }

    // ===== 문서 끝에서 다시 스크롤하면 이전·다음 페이지 =====

    // 문서 끝에 닿은 시각 (끝이 아니면 null). 짧은 페이지는 둘 다 값이 있음
    const edgeSince = { next: null, prev: null };
    let lastWheelTime = performance.now();      // 도착 직후 이어지는 관성은 새 동작이 아님
    let wheelSide = null;                       // 이번 휠 동작이 넘길 방향 (자격이 없으면 null)
    let stream = { peak: 0, low: 0, surge: 0 }; // 이번 휠 동작의 세기 변화
    let touchStart = null;                      // 자격이 있는 터치의 시작 좌표

    const pageNames = ['홈', '자기소개', '프로젝트 소개', '사진 소개', '연락·문의'];
    const hints = { next: null, prev: null };   // 끝에서 보이는 안내 링크
    let progress = null;                        // 쌓인 휠 이동량 { side, distance, timer }

    // 소수점 스크롤 위치와 모바일 튕김을 고려해 여유를 두고 판정
    function isAtEdge(side) {
        return side === 'next'
            ? Math.ceil(window.scrollY + window.innerHeight) >= root.scrollHeight - 2
            : window.scrollY <= 2;
    }

    function updateEdges() {
        for (const side of ['next', 'prev']) {
            // 문서를 다 읽기 전에는 판정하지 않음
            if (document.readyState === 'loading' || !isAtEdge(side)) {
                edgeSince[side] = null;
            } else if (edgeSince[side] === null) {
                edgeSince[side] = performance.now();
            }

            if (hints[side]) {
                hints[side].classList.toggle('is-visible', edgeSince[side] !== null);
            }
        }

        // 끝에서 벗어나면 쌓인 진행률도 버리기
        if (progress && edgeSince[progress.side] === null) {
            resetProgress();
        }
    }

    function setBar(side, ratio) {
        if (hints[side]) {
            hints[side].style.setProperty('--progress', Math.min(Math.max(ratio, 0), 1));
        }
    }

    function resetProgress() {
        if (progress) {
            clearTimeout(progress.timer);
            setBar(progress.side, 0);
            progress = null;
        }
    }

    // 마우스 휠처럼 끊어지는 입력도 이어서 쌓이도록 잠시 유지
    function addProgress(side, amount) {
        if (!progress || progress.side !== side) {
            resetProgress();
            progress = { side, distance: 0 };
        }

        clearTimeout(progress.timer);
        progress.timer = setTimeout(resetProgress, PROGRESS_HOLD_MS);
        progress.distance += amount;
        setBar(side, progress.distance / WHEEL_DISTANCE);

        return progress.distance >= WHEEL_DISTANCE;
    }

    // 첫 페이지의 이전, 마지막 페이지의 다음은 없음 (순환하지 않음)
    function getNeighborUrl(side) {
        const index = pageOrder.indexOf(getPath(new URL(window.location.href)));
        const path = index === -1 ? undefined : pageOrder[index + (side === 'next' ? 1 : -1)];

        return path ? new URL(path, window.location.href) : null;
    }

    // 입력창, 선택 목록, 자체 스크롤이 있는 영역에서 시작한 입력은 제외
    function isInsideScrollArea(target) {
        let element = target instanceof Element ? target : target.parentElement;

        while (element && element !== document.body && element !== root) {
            if (element.matches('input, textarea, select, [contenteditable]')) {
                return true;
            }
            if (element.scrollHeight > element.clientHeight
                && /auto|scroll/.test(window.getComputedStyle(element).overflowY)) {
                return true;
            }
            element = element.parentElement;
        }

        return false;
    }

    // 사진 확대 화면(js/photo-viewer.js)이 열려 있는지
    function isViewerOpen() {
        return root.classList.contains('viewer-open');
    }

    // 확대 화면을 열고 닫을 때 쌓인 스크롤 입력을 비우기
    function resetScrollInput() {
        resetProgress();
        setBar('next', 0);
        setBar('prev', 0);
        wheelSide = null;
        touchStart = null;
        stream = { peak: 0, low: Infinity, surge: 0 };  // 남은 관성을 '다시 쓸기'로 보지 않게
        lastWheelTime = performance.now();              // 이어지는 관성은 새 동작이 아님
    }

    // 동작을 시작하는 순간 그 방향의 끝에 이미 머물러 있어야 자격이 있음
    function canStartScrollTurn(event, side) {
        checkEntering();
        const ready = phase === 'idle' && !event.defaultPrevented && isAtEdge(side)
            && edgeSince[side] !== null && performance.now() - edgeSince[side] >= REST_MS
            && (!window.visualViewport || window.visualViewport.scale <= 1.01)   // 확대 중 제외
            && !isInsideScrollArea(event.target);
        updateEdges();

        return ready;
    }

    // 끝에 닿으면 보이는 안내 (눌러서도 이동)
    function createHint(side) {
        const url = getNeighborUrl(side);

        if (!url) {
            return;
        }

        const name = pageNames[pageOrder.indexOf(url.pathname)];
        const link = document.createElement('a');
        link.className = `scroll-hint scroll-hint-${side}`;
        link.href = url.href;

        const arrow = document.createElement('span');
        arrow.setAttribute('aria-hidden', 'true');
        arrow.textContent = side === 'next' ? '↓ ' : '↑ ';
        link.append(arrow, side === 'next' ? `더 내리면 ${name}` : `더 올리면 ${name}`);

        const bar = document.createElement('span');
        bar.className = 'scroll-hint-bar';
        bar.setAttribute('aria-hidden', 'true');
        link.append(bar);

        // 보조키·가운데 클릭은 브라우저 기본 동작 유지
        link.addEventListener('click', (event) => {
            if (event.button !== 0 || event.ctrlKey || event.metaKey
                || event.shiftKey || event.altKey) {
                return;
            }
            event.preventDefault();
            checkEntering();
            turnTo(side);
        });

        document.body.append(link);
        hints[side] = link;
    }

    function turnTo(side) {
        const url = getNeighborUrl(side);
        resetProgress();

        if (url && phase === 'idle' && getMain()) {
            leave(url, side === 'prev');    // 이전 페이지는 맨 아래에서 시작
        }
    }

    // 관성은 점점 약해지므로, 약해진 뒤 두 번 연속 세지면 새로 쓸어 넘긴 것
    function isSwipeAgain(amount) {
        const faded = stream.low <= stream.peak * 0.4;

        if (faded && amount >= Math.max(12, stream.low * 3)) {
            stream.surge += 1;              // 한 번 튄 값은 무시
        } else {
            stream.surge = 0;
            stream.low = amount >= stream.peak ? amount : Math.min(stream.low, amount);
            stream.peak = Math.max(stream.peak, amount);
        }

        return stream.surge >= 2;
    }

    // 휠·트랙패드: 입력이 끊기거나 다시 세지면 새 동작, 그 외의 관성은 한 동작
    function handleWheel(event) {
        const unit = [1, 16, window.innerHeight][event.deltaMode];
        const amount = Math.abs(event.deltaY) * unit;
        const isNewGesture = event.timeStamp - lastWheelTime >= WHEEL_GAP_MS
            || isSwipeAgain(amount);
        lastWheelTime = event.timeStamp;

        // 사진 확대 중의 입력은 쌓지 않음 (닫은 뒤 남은 관성도 같은 동작으로 처리)
        if (isViewerOpen()) {
            stream = { peak: amount, low: amount, surge: 0 };
            wheelSide = null;
            resetProgress();
            return;
        }

        if (isNewGesture) {
            stream = { peak: amount, low: amount, surge: 0 };
        }
        const vertical = Math.abs(event.deltaY) > Math.abs(event.deltaX)
            && !event.ctrlKey && !event.shiftKey;    // 확대·가로 스크롤 제외
        const side = vertical ? (event.deltaY > 0 ? 'next' : 'prev') : null;

        // 반대 방향으로 움직이면 쌓인 진행률 버리기
        if (progress && side && side !== progress.side) {
            resetProgress();
        }

        if (isNewGesture) {
            wheelSide = side && canStartScrollTurn(event, side) ? side : null;
        }

        // 도중에 방향이 바뀌거나 전환이 시작되면 이번 동작은 무효
        if (!wheelSide || side !== wheelSide || phase !== 'idle' || !isAtEdge(side)) {
            wheelSide = null;
            return;
        }

        if (addProgress(side, amount)) {
            wheelSide = null;
            turnTo(side);
        }
    }

    // 터치: 끝에서 손을 새로 대고 쓸어 넘긴 뒤 떼면 이동
    function handleTouchStart(event) {
        if (isViewerOpen()) {
            touchStart = null;
            return;
        }

        const touch = event.touches[0];
        const single = event.touches.length === 1;
        const next = single && canStartScrollTurn(event, 'next');
        const prev = single && canStartScrollTurn(event, 'prev');

        touchStart = next || prev
            ? { x: touch.clientX, y: touch.clientY, next, prev }
            : null;
    }

    function handleTouchMove(event) {
        if (event.touches.length > 1) {
            touchStart = null;      // 두 손가락 확대 동작
        }

        const up = touchStart ? touchStart.y - event.touches[0].clientY : 0;

        // 자격이 있는 방향으로 끌고 있는 만큼 막대 채우기
        for (const side of ['next', 'prev']) {
            const pull = side === 'next' ? up : -up;
            const allowed = touchStart && touchStart[side] && isAtEdge(side);
            setBar(side, allowed ? pull / SWIPE_DISTANCE : 0);
        }
    }

    function handleTouchEnd(event) {
        const start = touchStart;
        touchStart = null;
        setBar('next', 0);
        setBar('prev', 0);

        if (!start || event.touches.length > 0) {
            return;
        }

        const touch = event.changedTouches[0];
        const up = start.y - touch.clientY;                 // 음수면 아래로 쓸기
        const side = up > 0 ? 'next' : 'prev';

        if (start[side] && Math.abs(up) >= SWIPE_DISTANCE
            && Math.abs(up) > Math.abs(start.x - touch.clientX) * 1.5 && isAtEdge(side)) {
            turnTo(side);
        }
    }

    // 전환으로 넘어왔으면 저장 정보를, 아니면 null (새로고침·뒤로 가기는 제외)
    function getArrival() {
        const current = new URL(window.location.href);
        const turn = takeTurn();
        const navigation = performance.getEntriesByType('navigation')[0];

        if (!turn || turn.target !== getPath(current) + current.search
            || (navigation && navigation.type !== 'navigate')) {
            return null;
        }

        return {
            direction: turn.direction === 'backward' ? 'backward' : 'forward',
            atBottom: turn.atBottom === true,
        };
    }

    function playEnter(direction) {
        waiting = { name: `page-enter-${direction}`, done: resetTurn };
        root.classList.add('page-turning', `page-enter-${direction}`);
    }

    // 맨 아래로 맞추고, 로딩 중 높이가 늘면 한 번 더 (그 전에 사용자가 조작하면 그대로 둠)
    function alignToBottom() {
        const scrollDown = () => window.scrollTo({ top: root.scrollHeight, behavior: 'instant' });
        const inputs = ['wheel', 'touchstart', 'pointerdown', 'keydown'];
        let touched = false;
        const markTouched = () => {
            touched = true;
        };

        scrollDown();
        inputs.forEach((type) => window.addEventListener(type, markTouched, { passive: true }));
        window.addEventListener('load', () => {
            if (!touched) {
                scrollDown();
            }
            inputs.forEach((type) => window.removeEventListener(type, markTouched));
        }, { once: true });
    }

    // 문서를 다 읽은 뒤: 맨 아래 도착이면 먼저 옮기고 나서 등장 효과 시작
    function handleReady() {
        if (arrival && arrival.atBottom) {
            alignToBottom();
            root.classList.remove('page-waiting');

            if (phase === 'entering' && getMain()) {
                setTurnOrigin();
                playEnter(arrival.direction);
            }
        }

        checkEntering();
        createHint('prev');
        createHint('next');
        updateEdges();      // 화면보다 짧은 페이지는 처음부터 양쪽 끝
        // details 펼치기처럼 스크롤 없이 높이가 바뀌는 경우
        new ResizeObserver(updateEdges).observe(document.body);
    }

    // 1) 즉시 실행: 본문이 그려지기 전에 도착 상태 준비
    const arrival = getArrival();

    // 첫 페이지가 아니면 맨 위에서 당길 때의 새로고침을 막기 (이전 페이지 이동과 겹침)
    if (getNeighborUrl('prev')) {
        root.classList.add('has-prev-page');
    }
    // 푸터 여백은 도착 위치를 옮기기 전에 적용
    if (getNeighborUrl('next')) {
        root.classList.add('has-next-page');
    }

    if (arrival) {
        if (arrival.atBottom) {
            root.classList.add('page-waiting');     // 옮기기 전까지 본문을 숨김
        }

        if (!reducedMotion.matches) {
            phase = 'entering';

            if (!arrival.atBottom) {
                playEnter(arrival.direction);
            }
        }
    }

    // 2) 이벤트도 바로 연결: 다른 스크립트가 늦어도 종료를 놓치지 않고 클릭 규칙이 적용됨
    document.addEventListener('animationstart', (event) => {
        if (isWaitedEvent(event)) {
            startFallback();
        }
    });

    document.addEventListener('animationend', (event) => {
        if (isWaitedEvent(event)) {
            finishWaiting();
        }
    });

    document.addEventListener('click', handleClick);
    document.addEventListener('photo-viewer-open', resetScrollInput);
    document.addEventListener('photo-viewer-close', resetScrollInput);

    // passive: 기본 스크롤·확대를 막지 않고 지켜보기만 함
    const passive = { passive: true };
    document.addEventListener('wheel', handleWheel, passive);
    document.addEventListener('touchstart', handleTouchStart, passive);
    document.addEventListener('touchmove', handleTouchMove, passive);
    document.addEventListener('touchend', handleTouchEnd, passive);
    document.addEventListener('touchcancel', () => {
        touchStart = null;
        setBar('next', 0);
        setBar('prev', 0);
    }, passive);

    // scroll 이벤트는 끝 상태만 기록하며 이동을 일으키지 않음
    window.addEventListener('scroll', updateEdges, passive);
    window.addEventListener('resize', updateEdges);
    window.addEventListener('load', updateEdges);

    // 뒤로·앞으로 가기로 저장된 화면이 복원되면 전환 상태 지우기
    window.addEventListener('pageshow', (event) => {
        if (event.persisted) {
            takeTurn();
            resetTurn();
            // 복원 전의 입력 상태는 버리기
            lastWheelTime = performance.now();
            wheelSide = null;
            touchStart = null;
            resetProgress();
            edgeSince.next = null;
            edgeSince.prev = null;
            updateEdges();
        }
    });

    // 3) 문서를 다 읽은 뒤의 도착 처리 (종료 이벤트를 놓친 경우의 안전장치 포함)
    document.addEventListener('DOMContentLoaded', handleReady);
})();
