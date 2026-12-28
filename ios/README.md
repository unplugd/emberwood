# 숲의 심장 · iPhone 베타

iOS 16 이상 iPhone용으로 구성한 UIKit 앱입니다. 기존 게임과 음악, 맵은 앱 안에 포함되며 WKWebView에서 동작합니다. 파티 통신은 Swift URLSession이 담당합니다. 웹의 저장 데이터는 자동 이전되지 않습니다. 파티 초대 링크는 웹에서 열리므로 앱에서는 8자리 코드로 참가하세요.

## 처음 배포할 때

1. Mac에 Xcode 26 이상을 설치하고 Settings → Accounts에서 Apple Developer Program 팀 계정으로 로그인합니다. 키 파일이나 인증서를 저장소에 넣지 마세요.
2. 폴더 전체를 유지하고 Emberwood.xcodeproj를 엽니다. Emberwood 대상의 Signing & Capabilities에서 자동 서명과 유료 팀을 선택합니다. 기본 Bundle ID는 `com.unplugd.emberwood`입니다. 이미 사용 중이면 팀 소유의 고유 ID로 변경하세요. 실제 아이폰을 선택해 실행하면 자동 서명이 앱 ID를 등록할 수 있습니다.
3. [App Store Connect](https://appstoreconnect.apple.com/apps)에서 앱 추가를 선택합니다. iOS, 한국어, 같은 Bundle ID, 사용 가능한 앱 이름과 고유 SKU(예시 EMBERWOOD-IOS-001)를 입력합니다. 기존 앱이면 기존 레코드를 사용합니다.
4. Xcode에서 Any iOS Device를 선택하고 Product → Archive → Distribute App → App Store Connect → Upload를 진행합니다. 같은 버전의 다음 업로드는 Build를 2, 3처럼 올립니다.
5. 처리가 끝나면 TestFlight 탭에서 내부 그룹에 빌드와 테스터를 추가합니다. 일반 친구는 외부 그룹에 추가하며 첫 외부 빌드는 베타 심사가 필요합니다. 테스트 설명, 연락처, 개인정보 처리방침 등 요청된 정보를 실제 서비스에 맞춰 작성합니다. 초대받은 사람은 iPhone의 TestFlight에서 설치합니다.

## 터미널 대안

압축을 푼 최상위 폴더에서 실행합니다. Xcode 로그인과 앱 레코드 설정은 동일합니다. 첫 명령은 서명 없이 컴파일과 리소스를 검사합니다. 두 번째 명령은 실제로 업로드합니다. 예시 팀 ID를 실제 10자리 값으로 변경하세요.

```sh
bash ios/testflight.sh check
bash ios/testflight.sh upload ABCDE12345 com.unplugd.emberwood 1
```

## 기기 점검

- 첫 화면에서 **풍경 감상**을 열어 황혼·달빛·눈보라를 전환하고 드래그해 수면과 성의 반사를 확인합니다. 기기 회전과 앱 복귀 후에도 화면이 유지되는지 점검합니다.
- 솔로 일시 정지 메뉴의 **환경 그래픽**에서 현재 모드를 확인합니다. 자동과 절전에서 연속 이동·회피를 비교하고 2D 전환 후 다시 자동으로 돌아옵니다. `호환 모드`라고 표시되면 WebGL 2 효과 대신 CPU 지형을 사용하고 있습니다.

- 비행기 모드에서 서비를 선택하고 첫 맵까지 진입한 다음 가로·세로 전환, 이동과 동시 소환을 확인합니다.
- 늑대 네 마리, 공격 유인, 소환 한도, 종료 후 이어하기, 전화 수신 이후 사운드 복귀를 확인합니다.
- 네트워크를 켜고 두 기기에서 파티 생성, 코드 참가, 같은 장면 진입과 지역 전환을 시험합니다. Apple에 제출하기 전 실제 데이터 수집과 개인정보 매니페스트, 암호화 응답을 확인합니다.
