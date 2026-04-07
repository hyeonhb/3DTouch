# 3D Touch Research App

iPhone 3D Touch 지원 기기에서 압력(force) 데이터를 수집하는 연구용 앱입니다.  
UI/저장/세션 관리는 React Native, 터치 압력 입력은 iOS Native(Swift)로 처리합니다.

## 프로젝트 구조

- `ThreeDTouchResearch/`: 앱 소스 코드
- `docs/`: 데이터 포맷 및 아키텍처 문서
  - `docs/csv_column_guide.md`
  - `docs/architecture_overview.md`

## 주요 기능

- 3D Touch 압력 샘플 연속 수집 (`begin/move/end`)
- 세션 시작/종료/저장 분리
- 사람(폴더) 단위 저장 폴더 생성 및 선택
- 로컬 CSV 저장 (`0.csv`, `1.csv`, `2.csv` ...)
- 앱 내부 파일 목록/삭제

## 사전 요구사항

- macOS + Xcode
- Node.js 18 이상
- CocoaPods
- iOS 실기기(3D Touch 지원 모델 권장: iPhone 6s ~ iPhone XS 계열)

## 설치 및 실행

```bash
git clone <YOUR_REPO_URL>
cd 3DTouch/ThreeDTouchResearch
npm install
cd ios
pod install
cd ..
```

### 1) Metro 실행

```bash
npm start
```

### 2) iOS 실행

시뮬레이터:

```bash
npx react-native run-ios
```

실기기:

```bash
npx react-native run-ios --device "아이폰이름"
```

기기 이름 확인:

```bash
xcrun xctrace list devices
```

## 실기기 최초 1회 설정

실기기 실행이 처음이면 서명 설정이 필요합니다.

1. `ThreeDTouchResearch/ios/ThreeDTouchResearch.xcworkspace`를 Xcode로 엽니다.
2. `Targets > ThreeDTouchResearch > Signing & Capabilities` 이동
3. `Team` 선택, `Bundle Identifier`를 고유 값으로 설정
4. 다시 터미널에서 `npx react-native run-ios --device "아이폰이름"` 실행

## 앱 사용 방법

1. `저장 폴더 선택`에서 새 폴더 생성 또는 기존 폴더 선택
2. `세션 시작` 버튼 클릭
3. 측정 영역을 눌러 force 수집
4. `세션 종료` 클릭
5. `종료된 세션 파일 저장` 클릭

저장 파일은 선택 폴더 안에 순차 번호로 생성됩니다:

- `0.csv`
- `1.csv`
- `2.csv`

## 저장 경로

iOS Documents 경로 아래:

- `force_sessions/<선택폴더>/<N>.csv`

Files 앱 노출이 켜져 있으므로 다음 위치에서 확인 가능합니다:

- Files 앱 > 탐색 > 나의 iPhone > ThreeDTouchResearch

## CSV 컬럼

저장 CSV 컬럼 설명은 아래 문서 참고:

- `docs/csv_column_guide.md`

## 트러블슈팅

- **`requireNativeComponent ... was not found in UIManager`**
  - 네이티브 변경 후 앱을 다시 빌드하세요.
  - 필요 시 iOS 클린 빌드:
    ```bash
    cd ios
    xcodebuild -workspace ThreeDTouchResearch.xcworkspace -scheme ThreeDTouchResearch -configuration Debug -sdk iphoneos clean
    cd ..
    npx react-native run-ios --device "아이폰이름"
    ```

- **Files 앱에 저장 파일이 안 보임**
  - 앱에서 저장 버튼을 실제로 눌렀는지 확인
  - 앱 재실행 또는 재설치 후 다시 저장

