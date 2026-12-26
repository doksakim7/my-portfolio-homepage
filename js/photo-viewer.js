// 사진 확대 보기: 사진 링크를 <dialog>로 열기 (홈·사진 소개 페이지)
// JavaScript가 없으면 링크가 원래대로 이미지 파일을 열어 줌
(() => {
    const root = document.documentElement;
    // 문서에 적힌 순서 = 이전·다음 이동 순서
    const links = [...document.querySelectorAll('a.photo-frame, .photo-frame > a, .featured-photo > a')];

    if (!links.length || typeof HTMLDialogElement !== 'function') {
        return;
    }

    const dialog = document.createElement('dialog');
    dialog.className = 'photo-viewer';
    dialog.setAttribute('aria-label', '사진 확대 보기');

    const closeButton = document.createElement('button');
    closeButton.type = 'button';
    closeButton.className = 'viewer-close';
    closeButton.setAttribute('aria-label', '닫기');
    closeButton.textContent = '✕';

    function createArrow(side, label, symbol) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = `viewer-arrow viewer-${side}`;
        button.setAttribute('aria-label', label);

        const icon = document.createElement('span');
        icon.setAttribute('aria-hidden', 'true');
        icon.textContent = symbol;
        button.append(icon);

        return button;
    }

    const prevButton = createArrow('prev', '이전 사진', '‹');
    const nextButton = createArrow('next', '다음 사진', '›');

    const stage = document.createElement('div');    // 사진이 들어갈 남은 공간
    stage.className = 'viewer-stage';

    const caption = document.createElement('div');
    caption.className = 'viewer-caption';
    caption.tabIndex = 0;       // 긴 설명은 키보드로도 스크롤

    dialog.append(closeButton, prevButton, stage, nextButton, caption);
    document.body.append(dialog);

    let opener = null;              // 닫은 뒤 초점을 돌려줄 링크
    let pressedOutside = false;     // 누르기 시작한 곳도 바깥이었는지
    let current = 0;                // 지금 보는 사진의 순번

    // 전시 작품은 옆의 설명 묶음, 나머지는 figcaption
    function getDescription(link) {
        const work = link.closest('.work');

        if (work) {
            return [...work.querySelector(':scope > div').children];
        }

        const figcaption = link.closest('figure')?.querySelector('figcaption');

        if (!figcaption) {
            return [];
        }

        const text = document.createElement('p');
        text.textContent = figcaption.textContent;
        return [text];
    }

    // 사진·대체 텍스트·설명을 한 번에 교체
    function show(index) {
        const link = links[index];
        const description = getDescription(link);
        // 새 img로 바꿔서 이전 사진이 새 설명과 함께 남지 않게
        const image = document.createElement('img');
        image.src = link.href;
        image.alt = link.querySelector('img').alt;

        current = index;
        stage.replaceChildren(image);
        caption.replaceChildren(...description.map((node) => node.cloneNode(true)));
        caption.hidden = description.length === 0;
        caption.scrollTop = 0;
        prevButton.disabled = index === 0;
        nextButton.disabled = index === links.length - 1;
    }

    // 처음과 끝은 순환하지 않음
    function move(step) {
        const index = current + step;

        if (index < 0 || index >= links.length) {
            return;
        }

        const pressed = document.activeElement;
        show(index);

        // 누르던 버튼이 비활성화되면 초점을 반대쪽 버튼으로
        if (pressed === prevButton && prevButton.disabled) {
            nextButton.focus();
        } else if (pressed === nextButton && nextButton.disabled) {
            prevButton.focus();
        }
    }

    function open(link) {
        opener = link;
        show(links.indexOf(link));

        document.dispatchEvent(new Event('photo-viewer-open'));     // js/common.js가 입력 초기화
        root.classList.add('viewer-open');  // 배경 스크롤·페이지 전환 차단
        dialog.showModal();
        caption.scrollTop = 0;
    }

    function isOutside(target) {
        return !target.closest('img, button, .viewer-caption');
    }

    links.forEach((link) => {
        link.addEventListener('click', (event) => {
            // 보조키·가운데 클릭은 새 탭 열기 등 기본 동작 유지
            if (event.button !== 0 || event.ctrlKey || event.metaKey
                || event.shiftKey || event.altKey) {
                return;
            }

            event.preventDefault();

            // 책장 전환 중의 입력은 무시
            if (!root.classList.contains('page-turning')) {
                open(link);
            }
        });
    });

    closeButton.addEventListener('click', () => dialog.close());
    prevButton.addEventListener('click', () => move(-1));
    nextButton.addEventListener('click', () => move(1));

    dialog.addEventListener('pointerdown', (event) => {
        pressedOutside = isOutside(event.target);
    });

    dialog.addEventListener('click', (event) => {
        if (pressedOutside && isOutside(event.target)) {
            dialog.close();
        }
        pressedOutside = false;
    });

    // 닫기 버튼·Escape·바깥 클릭 모두 여기서 정리
    dialog.addEventListener('close', () => {
        if (dialog.open) {
            return;     // 늦게 도착한 이전 닫힘 알림은 무시
        }
        document.dispatchEvent(new Event('photo-viewer-close'));
        root.classList.remove('viewer-open');
        opener?.focus({ preventScroll: true });
    });
})();
