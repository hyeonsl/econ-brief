export type Locale='ko'|'en';
const messages={
 home:['홈','Home'], feed:['피드','Feed'], menu:['메뉴','Menu'], today:['Today','Today'], following:['구독','Following'], saved:['저장','Saved'],
 all:['전체','All'], allKeywords:['모든 키워드','All keywords'], search:['자료 검색','Search research'], searchPlaceholder:['제목·초록·기관 검색','Search title, abstract or institution'],
 searchHint:['저장된 자료에서 검색합니다.','Search locally cached publications.'], searchCount:['{count}개 결과','{count} results'],
 refresh:['새로고침','Refresh'], loading:['최신 자료를 확인하는 중입니다','Checking for new publications'],
 noItems:['표시할 자료가 없습니다','No publications to display'],
 noItemsHelp:['기관·자료 유형·키워드를 확인하거나 아래로 당겨 새로고침하세요.','Check your sources, publication types and keywords, or pull down to refresh.'],
 sourceError:['수집 오류','Source error'], sourceErrorShort:['일부 채널에서 자료를 가져오지 못했습니다 ({count}) · 자세히','Some feeds failed ({count}) · Details'],
 noChannels:['선택한 자료 유형이 없습니다.','No publication types selected.'], saveFailed:['저장 실패','Unable to save'],
 officialUnavailable:['공식 사이트에 연결할 수 없습니다.','Unable to open the official website.'],
 itemMenu:['자료 메뉴','Publication options'], cancelSave:['저장 취소','Remove bookmark'], bookmark:['북마크에 저장','Save bookmark'], officialOpen:['공식 원문 보기','Open official publication'], close:['닫기','Close'],
 details:['자료 읽기','Read publication'], save:['저장','Save'], abstractTitle:['초록 · 피드 발췌','Abstract · Feed excerpt'],
 originalDownload:['원문 다운로드 · 앱에서 읽기','Download original · Read in app'],
 originalSaved:['저장된 원문 열기','Open saved original'],
 originalDownloading:['원문 저장 중…','Saving original…'],
 originalError:['원문 다운로드 실패','Original download failed'],
 originalSavedHint:['다운로드한 PDF 또는 공개 원문 텍스트를 오프라인에서 읽을 수 있습니다.','Downloaded PDFs or public original page text can be read offline.'],
 bookmarkWithoutOriginal:['북마크는 저장됐지만 원문 파일은 저장하지 못했습니다.','Bookmark saved, but the original file could not be downloaded.'],
 openWebInApp:['앱에서 원문 웹페이지 보기','View official page in app'],
 originalOfflineStatus:['원문 저장 완료','Original saved offline'],
 originalLarge:['원문은 기기에 저장됩니다. 모바일 데이터 사용량에 유의하세요.','The original is stored on this device. Mobile data charges may apply.'],

 noAbstract:['이 자료의 RSS에는 초록이 포함되어 있지 않습니다. 공식 원문을 참조하세요.','No abstract was provided by the official feed. See the original publication.'],
 aiHelper:['AI 읽기 도우미','AI reading assistant'], aiExcerptNotice:['AI는 표시된 초록·발췌만 분석합니다. PDF 전문을 읽은 결과가 아닙니다.','AI analyzes only the excerpt shown here, not the full PDF.'],
 aiGenerating:['요약 중...','Summarizing...'], aiAgain:['요약 다시 생성','Regenerate summary'], aiGenerate:['AI 요약 생성','Summarize with AI'],
 aiError:['AI 요약 실패','AI summary failed'], aiKeyNeeded:['API 키 필요','API key required'], aiKeyNeededHelp:['AI 설정에서 개인 API 키를 저장하세요.','Save your personal API key in AI settings.'], aiNoAbstract:['초록 없음','No abstract'], aiNoAbstractHelp:['이 자료에는 초록이 없어 정확한 요약을 생성할 수 없습니다.','An abstract is required for a grounded summary.'],
 aiEmpty:['요약을 받지 못했습니다.','No summary was returned.'],
 myFeed:['내 피드','My Feed'], feedSettings:['피드 맞춤 설정','Customize Feed'], feedSources:['피드 기관 설정','Feed sources'], homeSources:['홈 기관 설정','Home sources'],
 sourcesTypes:['기관 및 자료 유형','Institutions and publication types'],
 feedSourcesHelp:['피드에 포함할 기관과 각 기관의 자료 유형을 선택하세요. 홈과 독립적으로 설정됩니다.','Choose institutions and publication types for the feed, independently from Home.'],
 homeSourcesHelp:['홈의 Today 및 기관 탭에 표시할 기관·자료 유형을 설정합니다. 기관의 순서는 홈의 + 버튼에서 변경할 수 있습니다.','Choose which institutions and publication types appear on Home. Use + on Home to reorder institution tabs.'],
 newItemsHelp:['변경한 채널의 신규 게시물은 새로고침할 때 수집됩니다.','Changes to selected feeds apply on the next refresh.'],
 personalFeed:['내 관심 피드','Your personalized feed'], personalFeedHelp:['기관과 자료 유형, 키워드, AI 설정을 개별적으로 관리합니다.','Configure institutions, publication types, keywords and AI options.'],
 feedSourcesAction:['구독 기관 및 자료 종류','Subscribed sources and publication types'], feedSourcesCount:['{count}개 기관 · 자료 유형 선택','{count} institutions · Choose publication types'],
 keywords:['관심 키워드','Interest keywords'], noneKeywords:['등록된 키워드 없음','No keywords added'],
 aiProvider:['AI 제공업체·API 및 모델','AI providers, API and models'], aiProviderHelp:['OpenAI·Anthropic·Gemini API 키, 모델, 요약 언어와 형식','OpenAI, Anthropic and Gemini keys, models and summary options'],
 aiProviderSelect:['AI 서비스 선택','Choose AI provider'],
 aiProviderHint:['제공업체마다 별도 API 키를 저장합니다. 서버 없이 사용자 기기에서 공식 API에 직접 요청합니다.','Each provider has its own API key. Requests go directly from your device to official APIs.'],
 aiProviderCosts:['API 이용료는 각 서비스 계정에 청구될 수 있으며, 초록만 제공업체로 전송됩니다.','Your provider may charge for API usage. Only the abstract/excerpt is sent to the selected provider.'],
 aiProviderOpenAI:['OpenAI','OpenAI'], aiProviderAnthropic:['Anthropic (Claude)','Anthropic (Claude)'], aiProviderGemini:['Google Gemini','Google Gemini'],
 aiProviderModel:['모델 ID는 제공업체 계정의 사용 가능 모델에 맞게 입력하세요.','Enter a model ID accessible to your provider account.'],
 aiProviderKeyMissing:['선택한 서비스의 API 키가 없습니다.','The selected provider has no saved API key.'],
 registeredKeywords:['등록한 키워드','Your keywords'], keywordHelp:['한국어·영어 키워드를 함께 입력할 수 있습니다. 선택하면 삭제됩니다.','Add keywords in Korean or English. Tap one to remove it.'],
 keywordAdd:['키워드 추가','Add keywords'], keywordPlaceholder:['예: CPI, 통화정책','e.g. CPI, monetary policy'],
 keywordMore:['쉼표로 여러 키워드를 입력할 수 있습니다. 키워드가 없으면 구독한 모든 자료가 표시됩니다.','Separate multiple keywords with commas. Without keywords, all subscribed publications are shown.'],
 preferences:['환경설정','Preferences'], appearance:['화면 테마','Appearance'], colorTheme:['전체 컬러 테마','Color theme'], colorHelp:['배경, 탭, 버튼 색상을 함께 변경합니다.','Change the app background, tabs and buttons together.'],
 showAbstract:['헤드라인 아래 초록 표시','Show abstracts under headlines'], titleSize:['자료 제목 글자 크기','Headline text size'],
 titleSizeHelp:['목록과 상세 화면의 글자 크기를 변경합니다.','Adjust headline sizes in lists and detail screens.'],
 normal:['기본','Normal'], large:['크게','Large'], extra:['매우 크게','Extra large'],
 offline:['오프라인 읽기','Offline reading'], offlineHelp:['제목·초록·북마크·AI 요약과 다운로드한 PDF/웹페이지 텍스트는 오프라인으로 볼 수 있습니다. 공식 웹페이지 실시간 열람은 인터넷이 필요합니다.','Cached titles, abstracts, bookmarks, AI summaries and downloaded PDFs/page text work offline. Live official webpages require internet.'],
 language:['언어','Language'], languageHelp:['앱 메뉴와 설정에 적용합니다. 원문 제목·초록은 원래 언어로 유지됩니다.','Applies to app menus and settings. Publication titles and abstracts stay in their original language.'],
 korean:['한국어','Korean'], english:['영어','English'],
 aiSettings:['AI 설정','AI settings'], apiKey:['API 키','API key'], apiKeySave:['API 키 저장','Save API key'],
 apiHelp:['OpenAI API로 초록 기반 요약을 생성합니다. API 비용은 사용자 계정에 청구됩니다.','Summaries use your OpenAI API key and feed abstracts. API usage may incur charges.'],
 apiSecurity:['키는 기기의 보안 저장소에 저장하며 개발자 서버로 전송하지 않습니다.','Your key is saved securely on-device; no app server receives it.'],
 model:['사용 모델','Model'], modelHelp:['사용 가능한 모델 ID를 입력하세요.','Enter a model ID available to your account.'],
 summaryLanguage:['요약 언어','Summary language'], summaryFormat:['요약 형식','Summary format'],
 sum3:['핵심 3문장','3 key sentences'], sum5:['핵심 5문장','5 key sentences'], sumStructure:['연구질문·방법·결론','Question · Method · Findings'],
 aiNote:['자료 상세에서 요청할 때만 요약합니다. 초록 요약을 전문 분석으로 표시하지 않습니다.','Summaries are generated on request and are never labeled as full-text analysis.'],
 keySaved:['저장 완료','Saved'], keySavedHelp:['API 키가 기기 보안 저장소에 저장되었습니다.','API key saved securely on this device.'],
 topics:['관심 주제','Topics'], topicsHelp:['관심 주제를 눌러 맞춤 피드로 이동하세요.','Select a topic to open your personalized feed.'],
 quickSources:['기관 바로가기','Institutions'], editSources:['기관 탭 추가·순서 조절','Add or reorder institutions'],
 management:['관리 및 설정','Manage & settings'], homeSourcesAction:['홈 기관·자료 유형 선택','Home sources and types'], preferencesHelp:['테마 · 글자 크기 · 언어','Theme · Text size · Language'], aiSettingsAction:['AI 요약 설정','AI summary settings'],
 about:['앱 정보 및 이용 안내','About & terms'], aboutTitle:['EconBrief 정보','About EconBrief'],
 aboutHeading:['경제연구를 읽는 새로운 방법','A better way to read economic research'],
 aboutDescription:['여러 경제연구기관의 공식 공개 자료를 관심사에 따라 모아 읽습니다.','Explore official research from leading economic institutions in one personalized reader.'],
 sourceList:['공식 RSS 및 API','Official RSS and APIs'], sourceInfo:['공식 데이터 출처의 게시물을 직접 가져옵니다.','Publications are retrieved directly from official sources.'],
 rights:['자료 저작권','Content rights'], rightsHelp:['자료의 저작권은 원저작자에게 있습니다. 공식 출처가 허용하는 공개 원문만 개인 열람용으로 기기에 저장하며 재배포하지 않습니다.','Original content belongs to its rights holders. Only publicly accessible originals are locally saved for personal reading and not redistributed.'],
 privacy:['개인 데이터','Personal data'], privacyHelp:['구독과 북마크는 SQLite에, 개인 AI 키는 보안 저장소에 저장됩니다.','Subscriptions and bookmarks are stored locally; AI keys use secure storage.'],
 editSection:['기관 탭 편집','Customize institution tabs'], editSectionHelp:['기관을 추가·제거하거나 핸들을 드래그해 순서를 바꾸세요.','Add or remove institutions, or drag the handle to reorder.'],
 yourSections:['내 기관','Your institutions'], addSections:['기관 추가','Add institutions'], allAdded:['모든 기관이 추가되어 있습니다.','All institutions are added.'],
 restore:['기본값 복원','Reset to default'], done:['완료','Done'], back:['뒤로','Back'],
 mins:['{count}분 전','{count} min ago'], hours:['{count}시간 전','{count} hours ago'], days:['{count}일 전','{count} days ago'], noDate:['발행일 미확인','Date unknown'],
 noFeedExcerpt:['공식 피드에 초록이 없습니다. 원문에서 확인하세요.','The official feed did not provide an abstract.'],
 removeSource:['{name} 삭제','Remove {name}'], dragSource:['{name} 순서 변경','Drag to reorder {name}'],
 theme:['{name} 테마','{name} theme'],
 orange:['오렌지','Orange'], ocean:['오션 블루','Ocean blue'], emerald:['에메랄드','Emerald'], violet:['바이올렛','Violet'], teal:['틸','Teal'], rose:['로즈','Rose'], crimson:['레드','Crimson'], amber:['골드','Amber'],
 unknownError:['알 수 없는 오류','Unknown error']
} as const;
export type MessageKey=keyof typeof messages;
export function t(locale:Locale,key:MessageKey,vars:Record<string,string|number>={}):string{
 let s:string=messages[key][locale==='en'?1:0];
 for(const [k,v] of Object.entries(vars))s=s.split('{'+k+'}').join(String(v));
 return s;
}

export function agencyLabel(agency:{name:string;nameEn?:string}|undefined,locale:Locale):string{
 return agency?(locale==='en'?(agency.nameEn||agency.name):agency.name):'';
}
export function channelLabel(channel:{name:string;nameEn?:string}|undefined,locale:Locale):string{
 return channel?(locale==='en'?(channel.nameEn||channel.name):channel.name):'';
}
