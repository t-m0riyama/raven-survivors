#import <XCTest/XCTest.h>

void SynthesizeTap(CGPoint point);
/// Drags one finger; if `second` holds a point, another finger taps it meanwhile.
void SynthesizeDrag(CGPoint from, CGPoint to, NSValue *_Nullable second);
