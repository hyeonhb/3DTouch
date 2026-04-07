#import <React/RCTViewManager.h>

@interface RCT_EXTERN_MODULE(ForceTouchViewManager, RCTViewManager)

RCT_EXPORT_VIEW_PROPERTY(onSample, RCTBubblingEventBlock)
RCT_EXPORT_VIEW_PROPERTY(sessionId, NSString)

@end
