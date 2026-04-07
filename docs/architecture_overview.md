# 3D Touch Research App 아키텍처 설계도

이 문서는 React Native + iOS Native(Swift) 기반 압력 수집 앱의 구조와 데이터 흐름을 설명합니다.

## 1) 전체 구조

```mermaid
flowchart LR
  subgraph uiLayer [ReactNative UI Layer]
    appScreen[App.tsx]
    forceButton[ForceTouchButton.tsx]
    sessionCollector[SessionCollector]
    fileStore[fileStore.ts]
  end

  subgraph nativeLayer [iOS Native Layer]
    managerM[ForceTouchViewManager.m]
    managerSwift[ForceTouchViewManager.swift]
    nativeView[ForceTouchView.swift]
  end

  subgraph storageLayer [Device Local Storage]
    docDir[Documents/force_sessions]
    subjectFolder[SelectedSubjectFolder]
    csvFile[0.csv 1.csv 2.csv ...]
  end

  appScreen --> forceButton
  forceButton --> managerM
  managerM --> managerSwift
  managerSwift --> nativeView
  nativeView -->|begin move end sample events| forceButton
  forceButton --> appScreen
  appScreen --> sessionCollector
  appScreen --> fileStore
  fileStore --> docDir --> subjectFolder --> csvFile
```

## 2) 런타임 데이터 흐름

```mermaid
sequenceDiagram
  participant User as UserFinger
  participant RN as App.tsx
  participant Btn as ForceTouchButton
  participant Native as ForceTouchView.swift
  participant Collector as SessionCollector
  participant Store as fileStore.ts
  participant FS as iOSDocuments

  User->>RN: 세션 시작
  RN->>Collector: startSession(sessionId)
  User->>Btn: 측정 영역 터치
  Btn->>Native: touchesBegan/touchesMoved/touchesEnded
  Native-->>Btn: sample(eventType, force, maxForce, tMillis ...)
  Btn-->>RN: onSample(nativeEvent)
  RN->>Collector: addSample(sample)
  User->>RN: 세션 종료
  RN->>Collector: endSession()
  User->>RN: 종료된 세션 파일 저장
  RN->>Store: saveSessionCsv(sessionData, folderName)
  Store->>FS: force_sessions/<folder>/N.csv 저장
  Store-->>RN: saved file path
```

## 3) 파일/모듈 책임

- `App.tsx`
  - 세션 시작/종료/저장 상태 관리
  - 폴더 생성/선택, 파일 목록/삭제 UI
  - 저장 트리거 호출
- `src/native/ForceTouchButton.tsx`
  - 네이티브 뷰(`ForceTouchView`) 브릿지
  - 네이티브 샘플 이벤트를 RN으로 전달
- `ios/ThreeDTouchResearch/ForceTouchView.swift`
  - iOS `UITouch.force`, `maximumPossibleForce` 수집
  - `begin/move/end` 이벤트 샘플 생성
- `src/data/sessionCollector.ts`
  - 메모리 버퍼에 샘플 누적
  - 세션 요약(샘플 수, 평균 간격, peak force) 계산
- `src/data/fileStore.ts`
  - 폴더 단위 파일 저장/조회/삭제
  - 숫자 기반 파일명(`0.csv`, `1.csv`, ...) 생성

## 4) 저장 경로 규칙

- 루트: `Documents/force_sessions`
- 사람/그룹 단위 폴더: `Documents/force_sessions/<선택폴더>`
- 파일명: `0.csv`, `1.csv`, `2.csv` ...
  - 폴더 내 기존 숫자 파일 중 최대값 + 1

