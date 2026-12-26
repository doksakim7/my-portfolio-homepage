// 연락처 폼: 글자 수, 입력 검증, 미리보기 (전송 없이 브라우저 안에서만 처리)

// DOM 조회
const form = document.querySelector('.contact-form');
const submitButton = form.querySelector('button[type="submit"]');

const nameInput = document.querySelector('#contact-name');
const emailInput = document.querySelector('#contact-email');
const domainInput = document.querySelector('#contact-email-domain');
const domainSelect = document.querySelector('#contact-domain');
const telHint = document.querySelector('#tel-hint');
const countrySelect = document.querySelector('#contact-country');
const telInput = document.querySelector('#contact-tel');
const topicSelect = document.querySelector('#contact-topic');
const subjectInput = document.querySelector('#contact-subject');
const messageInput = document.querySelector('#contact-message');
const fileInput = document.querySelector('#contact-file');

const fileRemoveButton = document.querySelector('#file-remove');

const nameCount = document.querySelector('#name-count');
const nameLimit = document.querySelector('#name-limit');
const emailStatus = document.querySelector('#email-status');
const subjectCount = document.querySelector('#subject-count');
const subjectLimit = document.querySelector('#subject-limit');
const messageCount = document.querySelector('#message-count');
const messageLimit = document.querySelector('#message-limit');
const formError = document.querySelector('#form-error');
const preview = document.querySelector('#preview');
const previewList = document.querySelector('#preview-list');

// 글자 수를 표시하고, 넘치는 입력은 직전 값으로 되돌리는 기능 연결
function setUpCounter(input, count, warning, minimum) {
    const max = input.maxLength;
    let lastValue = input.value;

    // 넘침을 알아챌 수 있도록 JS가 실행될 때만 maxlength 대신 직접 제한
    input.removeAttribute('maxlength');

    function showCount() {
        const isEnough = input.value.trim().length >= minimum;

        count.textContent = `(${input.value.length}/${max})`;
        count.classList.toggle('is-valid', isEnough);
        // 최소 글자 수가 2 이상인 칸(이름, 본문)만 부족할 때 빨간색
        count.classList.toggle('is-short', !isEnough && minimum > 1);
    }

    function limitLength() {
        if (input.value.length > max) {
            const cursor = Math.max(0, input.selectionStart - (input.value.length - lastValue.length));
            input.value = lastValue;
            input.setSelectionRange(cursor, cursor);
            warning.textContent = `${max}자까지만 입력할 수 있습니다.`;
            warning.hidden = false;
        } else {
            lastValue = input.value;
            warning.hidden = true;
        }

        showCount();
    }

    // 한글 조합 중에는 값을 바꾸지 않고, 조합이 끝난 뒤 검사
    input.addEventListener('input', (event) => {
        if (!event.isComposing || input.value.length <= max) {
            limitLength();
        }
    });
    input.addEventListener('compositionend', limitLength);

    showCount();
    count.hidden = false;

    // 초기화할 때 호출할 함수
    return () => {
        lastValue = '';
        warning.hidden = true;
        count.textContent = `(0/${max})`;
        count.classList.remove('is-valid');
        count.classList.toggle('is-short', minimum > 1);
    };
}

// 조합한 주소의 형식은 브라우저의 type="email" 검사를 빌려 확인
const emailChecker = document.createElement('input');
emailChecker.type = 'email';

function isEmailFormat(address) {
    emailChecker.value = address;
    return emailChecker.validity.valid;
}

function getEmail() {
    return `${emailInput.value.trim()}@${domainInput.value.trim()}`;
}

// 이메일 길이 제한: 아이디, 도메인, 전체 주소
const MAX_EMAIL_ID = 64;
const MAX_EMAIL_DOMAIN = 189;
const MAX_EMAIL = 254;

// 칸에 들어온 전체 주소를 @ 기준으로 나누기 (나눴으면 true)
function splitFullEmail() {
    const at = emailInput.value.indexOf('@');

    if (at === -1) {
        return false;
    }

    const typedDomain = emailInput.value.slice(at + 1);

    // @ 뒤가 비어 있으면 이미 골라 둔 도메인은 그대로 유지
    if (typedDomain !== '') {
        domainSelect.value = '';
        domainInput.readOnly = false;
        domainInput.value = typedDomain;
    }

    emailInput.value = emailInput.value.slice(0, at);
    return true;
}

// 앞뒤 공백을 뺀 값으로 검사해, 문제가 있는 [입력창, 이유]를 반환
function findEmailError() {
    const id = emailInput.value.trim();
    const domain = domainInput.value.trim();

    if (id === '') {
        return [emailInput, '@ 앞을 입력해 주세요.'];
    }
    if (id.length > MAX_EMAIL_ID) {
        return [emailInput, `@ 앞은 ${MAX_EMAIL_ID}자까지 입력할 수 있습니다. (현재 ${id.length}자)`];
    }
    if (!isEmailFormat(`${id}@example.com`)) {
        return [emailInput, '@ 앞에 사용할 수 없는 글자가 있습니다.'];
    }
    if (domain === '') {
        return [domainInput, '@ 뒤를 입력해 주세요.'];
    }
    if (domain.length > MAX_EMAIL_DOMAIN) {
        return [domainInput, `@ 뒤는 ${MAX_EMAIL_DOMAIN}자까지 입력할 수 있습니다. (현재 ${domain.length}자)`];
    }
    if (!domain.includes('.') || !isEmailFormat(`a@${domain}`)) {
        return [domainInput, '@ 뒤는 gmail.com처럼 점(.)을 포함해 입력해 주세요.'];
    }
    if (getEmail().length > MAX_EMAIL) {
        return [domainInput, `이메일 전체는 ${MAX_EMAIL}자까지 입력할 수 있습니다.`];
    }
    return null;
}

// 검사 결과를 안내 문구와 브라우저 유효성 오류에 똑같이 반영
function showEmailStatus() {
    const error = findEmailError();

    emailInput.setCustomValidity('');
    domainInput.setCustomValidity('');

    if (error) {
        const [input, message] = error;
        input.setCustomValidity(message);
    }

    emailStatus.textContent = error ? error[1] : '올바른 이메일 형식입니다.';
    emailStatus.classList.toggle('is-valid', !error);
    emailStatus.classList.toggle('is-short', Boolean(error));
    emailStatus.hidden = emailInput.value === '' && domainInput.value === '';

    return error;
}

// 주소를 고르면 도메인 칸을 채우고, 직접 입력이면 비워서 쓰게 하기
function applyDomain() {
    domainInput.value = domainSelect.value;
    domainInput.readOnly = domainSelect.value !== '';

    if (!domainSelect.value) {
        domainInput.focus();
    }

    showEmailStatus();
}

// 선택한 나라의 자릿수를 입력창 조건과 안내에 반영
function applyPhoneRule(option) {
    const { min, max } = option.dataset;
    const range = min === max ? `${min}` : `${min}~${max}`;

    telInput.pattern = `[0-9]{${min},${max}}`;
    telInput.title = `숫자 ${range}자리`;
    telHint.textContent = `- 없이 숫자 ${range}자리를 입력해 주세요.`;
}

// 숫자와 +만 남기기: 자릿수를 넘어도 자르지 않음
function cleanPhone() {
    // 전각 숫자(１２３)는 일반 숫자로 바꿔 빠지지 않게 처리
    const clean = (text) => text.normalize('NFKC').replace(/[^0-9+]/g, '');
    const cleaned = clean(telInput.value);

    if (cleaned !== telInput.value) {
        const cursor = clean(telInput.value.slice(0, telInput.selectionStart)).length;
        telInput.value = cleaned;
        telInput.setSelectionRange(cursor, cursor);
    }
}

// 선택한 나라의 자릿수로 검사 (선택 항목이라 빈 값은 정상)
function showPhoneStatus() {
    const option = countrySelect.selectedOptions[0];
    const value = telInput.value;
    const min = Number(option.dataset.min);
    const max = Number(option.dataset.max);
    let message = '';

    applyPhoneRule(option);

    if (value.includes('+')) {
        message = `국가번호는 위에서 선택했으니 ${option.value} 부분은 빼고 입력해 주세요.`;
    } else if (value !== '' && (value.length < min || value.length > max)) {
        message = `${telInput.title}로 입력해 주세요. (현재 ${value.length}자리)`;
    }

    telInput.setCustomValidity(message);

    if (message) {
        telHint.textContent = message;
    }

    telHint.classList.toggle('is-valid', value !== '' && !message);
    telHint.classList.toggle('is-short', Boolean(message));

    return message;
}

// 오류 안내를 보여주고 해당 입력창으로 이동
function showError(input, text) {
    formError.textContent = text;
    formError.hidden = false;
    input.focus();
}

function hideError() {
    formError.textContent = '';
    formError.hidden = true;
}

// HTML 기본 검증(required, email 등)이 못 거르는 공백을 뺀 길이 검사
function validateTrimmed() {
    if (nameInput.value.trim().length < nameInput.minLength) {
        showError(nameInput, `이름은 공백을 빼고 ${nameInput.minLength}자 이상 입력해 주세요.`);
        return false;
    }

    if (subjectInput.value.trim() === '') {
        showError(subjectInput, '제목을 공백이 아닌 글자로 입력해 주세요.');
        return false;
    }

    if (messageInput.value.trim().length < messageInput.minLength) {
        showError(messageInput, `내용은 앞뒤 공백을 빼고 ${messageInput.minLength}자 이상 입력해 주세요.`);
        return false;
    }

    return true;
}

// radio, checkbox 옆에 적힌 한글 항목명
function getLabelText(input) {
    return input.parentElement.textContent.trim();
}

// 선택한 체크박스 이름을 배열에 모으기
function getInterests() {
    const interests = [];

    form.querySelectorAll('input[name="interest"]:checked').forEach((checkbox) => {
        interests.push(getLabelText(checkbox));
    });

    return interests;
}

// 입력값을 [제목, 내용] 목록으로 만들어 화면에 표시
function showPreview() {
    const purpose = form.querySelector('input[name="purpose"]:checked');
    const interests = getInterests();

    const rows = [
        ['이름', nameInput.value.trim()],
        ['이메일', getEmail()],
        ['전화번호', telInput.value ? `${countrySelect.selectedOptions[0].textContent} ${telInput.value}` : '입력 없음'],
        ['문의 목적', getLabelText(purpose)],
        ['관련 항목', topicSelect.value ? topicSelect.selectedOptions[0].textContent : '선택 없음'],
        ['관심 분야', interests.length > 0 ? interests.join(', ') : '선택 없음'],
        ['제목', subjectInput.value.trim()],
        ['내용', messageInput.value.trim()],
        ['참고 파일', fileInput.files.length > 0 ? fileInput.files[0].name : '선택 없음'],
    ];

    previewList.textContent = '';   // 이전 미리보기 비우기

    rows.forEach(([title, value]) => {
        const term = document.createElement('dt');
        const description = document.createElement('dd');
        term.textContent = title;
        description.textContent = value;    // 사용자 입력은 글자로만 표시
        previewList.append(term, description);
    });

    preview.hidden = false;
    preview.scrollIntoView({ block: 'start' });
}

// 전송과 새로고침 막기: 버튼을 켜기 전에 먼저 등록
form.addEventListener('submit', (event) => {
    event.preventDefault();
    hideError();
    preview.hidden = true;

    if (!validateTrimmed()) {
        return;
    }

    // 조합한 이메일과 전화번호를 미리보기 직전에 최종 검사
    const emailError = showEmailStatus();

    if (emailError) {
        showError(...emailError);
        return;
    }

    const phoneError = showPhoneStatus();

    if (phoneError) {
        showError(telInput, phoneError);
        return;
    }

    showPreview();
});

const resetNameCount = setUpCounter(nameInput, nameCount, nameLimit, nameInput.minLength);
const resetSubjectCount = setUpCounter(subjectInput, subjectCount, subjectLimit, 1);
const resetMessageCount = setUpCounter(messageInput, messageCount, messageLimit, messageInput.minLength);

emailInput.addEventListener('input', () => {
    // 전체 주소를 붙여넣거나 입력하면 나눈 뒤 도메인 칸으로 이동
    if (splitFullEmail()) {
        domainInput.focus();
    }

    showEmailStatus();
});

domainInput.addEventListener('input', showEmailStatus);
domainSelect.addEventListener('change', applyDomain);

// 전각 입력 조합이 끝난 뒤에 정리
function updatePhone(event) {
    if (!event.isComposing) {
        cleanPhone();
    }
    showPhoneStatus();
}

telInput.addEventListener('input', updatePhone);
telInput.addEventListener('compositionend', updatePhone);
countrySelect.addEventListener('change', showPhoneStatus);

// 파일을 고르거나 끌어다 놓으면 삭제 버튼 표시
fileInput.addEventListener('change', () => {
    fileRemoveButton.hidden = fileInput.files.length === 0;
});

fileRemoveButton.addEventListener('click', () => {
    fileInput.value = '';
    fileRemoveButton.hidden = true;
    preview.hidden = true;      // 지운 파일명이 남지 않게
});

// 브라우저 검증에 막혀도 이전 미리보기가 남지 않게, 누르는 순간 숨김
submitButton.addEventListener('click', () => {
    preview.hidden = true;

    // 자동 완성 등으로 바뀐 값도 브라우저 검증 전에 다시 검사
    splitFullEmail();
    showEmailStatus();
    cleanPhone();
    showPhoneStatus();
});

// 다시 입력하면 오류 안내 지우기
form.addEventListener('input', hideError);

// 입력값 초기화는 HTML 기본 기능, 여기서는 추가한 화면만 정리
form.addEventListener('reset', () => {
    resetNameCount();
    emailStatus.hidden = true;
    emailInput.setCustomValidity('');
    domainInput.setCustomValidity('');
    telInput.setCustomValidity('');
    domainInput.readOnly = false;
    applyPhoneRule(countrySelect.querySelector('option[selected]'));
    telHint.classList.remove('is-valid', 'is-short');
    resetSubjectCount();
    resetMessageCount();
    fileRemoveButton.hidden = true;
    hideError();
    preview.hidden = true;
    previewList.textContent = '';
});

// 준비가 끝나면 메일 주소 목록을 보이고 제출 버튼 활성화
domainSelect.hidden = false;
submitButton.textContent = '작성 내용 확인';
submitButton.disabled = false;
