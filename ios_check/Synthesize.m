#import "Synthesize.h"

// Private XCTest classes. The public API cannot tap with one finger while another
// is dragging. If a new Xcode drops them, the assertion below says so.
@interface NSObject (XCTestPrivate)
- (id)initForTouchAtPoint:(CGPoint)point offset:(NSTimeInterval)offset;
- (void)moveToPoint:(CGPoint)point atOffset:(NSTimeInterval)offset;
- (void)liftUpAtOffset:(NSTimeInterval)offset;
- (id)initWithName:(NSString *)name interfaceOrientation:(NSInteger)orientation;
- (void)addPointerEventPath:(id)path;
- (BOOL)synthesizeWithError:(NSError **)error;
@end

static id Finger(CGPoint point, NSTimeInterval offset) {
  Class path = NSClassFromString(@"XCPointerEventPath");
  NSCAssert(path, @"XCPointerEventPath is missing from this Xcode");
  return [[path alloc] initForTouchAtPoint:point offset:offset];
}

static void Perform(NSArray *fingers) {
  Class type = NSClassFromString(@"XCSynthesizedEventRecord");
  NSCAssert(type, @"XCSynthesizedEventRecord is missing from this Xcode");
  id record = [[type alloc] initWithName:@"touch" interfaceOrientation:UIInterfaceOrientationPortrait];
  for (id finger in fingers) [record addPointerEventPath:finger];
  NSError *error = nil;
  BOOL done = [record synthesizeWithError:&error];
  NSCAssert(done, @"touch failed: %@", error);
}

void SynthesizeTap(CGPoint point) {
  id finger = Finger(point, 0);
  [finger liftUpAtOffset:0.08];
  Perform(@[ finger ]);
}

void SynthesizeDrag(CGPoint from, CGPoint to, NSValue *second) {
  id first = Finger(from, 0);
  for (int i = 1; i <= 10; i++)
    [first moveToPoint:CGPointMake(from.x + (to.x - from.x) * i / 10, from.y + (to.y - from.y) * i / 10)
              atOffset:0.1 + i * 0.03];
  [first moveToPoint:to atOffset:1.4];
  [first liftUpAtOffset:1.5];
  if (!second) return Perform(@[ first ]);
  id other = Finger(second.CGPointValue, 0.8);
  [other liftUpAtOffset:0.88];
  Perform(@[ first, other ]);
}
