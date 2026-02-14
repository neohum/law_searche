// Standard multi-article: 민법 제1~3조
export const CIVIL_LAW_SAMPLE = `제1조 (법원) 민사에 관하여 법률에 규정이 없으면 관습법에 의하고 관습법이 없으면 조리에 의한다.
제2조 (신의성실) ① 권리의 행사와 의무의 이행은 신의에 좇아 성실히 하여야 한다.
② 권리는 남용하지 못한다.
제3조 (권리능력의 존속기간) 사람은 생존한 동안 권리와 의무의 주체가 된다.`;

// Sub-article patterns: 제3조, 제3조의2, 제3조의3
export const HOUSING_LEASE_SAMPLE = `제3조 (대항력 등) ① 임대차는 그 등기가 없는 경우에도 임차인이 주택의 인도와 주민등록을 마친 때에는 그 다음 날부터 제삼자에 대하여 효력이 생긴다.
② 임차주택의 양수인은 임대인의 지위를 승계한 것으로 본다.
제3조의2 (보증금의 회수) ① 임차인이 임대차가 끝난 후 보증금을 돌려받지 못한 경우 임차주택의 환가대금에서 후순위권리자나 그 밖의 채권자보다 우선하여 보증금을 변제받을 수 있다.
② 임차인은 임차주택을 양수인에게 인도하지 아니하면 보증금을 받을 수 없다.
제3조의3 (보증금 중 일정액의 보호) 임차인은 보증금 중 일정액을 다른 담보물권자보다 우선하여 변제받을 권리가 있다. 이 경우 임차인은 주택에 대한 경매신청의 등기 전에 대항요건을 갖추어야 한다.`;

// Article without parenthesized title
export const NO_TITLE_ARTICLE = `제1조 이 법은 주택의 임대차에 관하여 민법에 대한 특례를 규정함으로써 국민의 주거생활의 안정을 보장함을 목적으로 한다.
제2조 이 법은 주거용 건물의 전부 또는 일부의 임대차에 관하여 적용한다.`;

// Text with no 제N조 patterns at all
export const NO_ARTICLES_TEXT = `대한민국헌법
유구한 역사와 전통에 빛나는 우리 대한국민은 3·1운동으로 건립된 대한민국임시정부의 법통과 불의에 항거한 4·19민주이념을 계승하고...`;

// Preamble text before first article
export const PREAMBLE_THEN_ARTICLES = `민법
[시행 2024. 5. 19.] [법률 제19964호, 2024. 2. 20., 일부개정]

제1조 (법원) 민사에 관하여 법률에 규정이 없으면 관습법에 의하고 관습법이 없으면 조리에 의한다.
제2조 (신의성실) 권리의 행사와 의무의 이행은 신의에 좇아 성실히 하여야 한다.`;

// High article numbers
export const HIGH_ARTICLE_NUMBER = `제999조 (유류분의 보전) 유류분권리자가 피상속인의 증여 및 유증으로 인하여 그 유류분에 부족이 생긴 때에는 부족한 한도에서 그 재산의 반환을 청구할 수 있다.
제999조의2 (기여분과의 관계) 기여분은 상속개시의 때의 피상속인의 재산가액에서 유증의 가액을 공제한 액을 초과하지 못한다.`;

// Single short article (should be included since content > 10 chars)
export const SINGLE_ARTICLE = `제100조 (부동산, 동산) ① 토지 및 그 정착물은 부동산이다.
② 부동산 이외의 물건은 동산이다.`;

// Very short chunk that should be skipped (< 10 chars)
export const SHORT_ARTICLE_TEXT = `제1조 짧음`;
