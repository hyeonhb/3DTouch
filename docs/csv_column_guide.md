# 3D Touch CSV 컬럼 가이드

이 문서는 `force_sample.csv`와 동일한 형식으로 저장되는 측정 CSV의 각 컬럼 의미를 설명합니다.

## 파일 개요

- 파일 형식: CSV (UTF-8)
- 1행: 헤더
- 2행 이후: 터치 샘플 이벤트 데이터
- 한 세션(`sessionId`) 안에 여러 번의 탭/프레스가 포함될 수 있습니다.

## 컬럼 설명

| 컬럼명 | 타입 | 예시 | 설명 |
|---|---|---|---|
| `participantId` | string | `P001` | 피험자/참여자 식별자 |
| `sessionId` | string | `session_1775103597828` | 세션 시작 시 생성된 ID. 동일 세션의 모든 샘플이 같은 값을 가짐 |
| `sequence` | number (int) | `0`, `1`, `2` | 개별 터치 스트로크 내 샘플 순번. `begin`에서 0으로 시작하고 `move/end`로 증가 |
| `eventType` | string | `begin`, `move`, `end` | 터치 이벤트 종류 (`begin`: 시작, `move`: 이동/압력변화 중, `end`: 종료) |
| `tMillis` | number (ms) | `57.98` | 해당 터치 스트로크의 시작(`begin`) 기준 경과 시간(ms) |
| `unixMillis` | number (ms epoch) | `1775103598159` | 샘플이 기록된 시각의 Unix epoch milliseconds |
| `force` | number | `0.233333...` | iOS가 제공한 순간 압력값 (`UITouch.force`) |
| `maxForce` | number | `6.666666...` | 해당 기기의 최대 측정 가능 force 스케일 값 (`UITouch.maximumPossibleForce`) |
| `normalizedForce` | number (0~1) | `0.035` | 정규화 압력값. `force / maxForce` |
| `deviceModel` | string | `iPhone X` | 측정 기기 모델명 |
| `iosVersion` | string | `16.7.15` | 측정 기기의 iOS 버전 |

## 해석 시 주의사항

- `force`와 `maxForce`는 iOS 터치 스케일 값입니다. 물리 단위(N)로 직접 해석하기보다는 상대 비교 지표로 사용하는 것이 안전합니다.
- 기기별 스케일 차이를 줄이려면 `normalizedForce`를 우선 사용하세요.
- `sequence`는 같은 `sessionId` 내에서도 각 터치 스트로크가 새로 시작될 때 다시 `0`으로 리셋됩니다.
- 샘플 간 절대 시간 비교가 필요하면 `unixMillis`, 스트로크 내부 시간 비교는 `tMillis`를 사용하세요.

## 간단 예시

- `eventType=begin`, `sequence=0`, `tMillis=0`  
  -> 새로운 터치 스트로크 시작 지점
- `eventType=move`  
  -> 누르고 있는 동안 압력이 변하는 중간 샘플
- `eventType=end`  
  -> 해당 스트로크의 마지막 샘플
