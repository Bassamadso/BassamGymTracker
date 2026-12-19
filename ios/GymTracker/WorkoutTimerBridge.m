#import <React/RCTBridgeModule.h>

@interface RCT_EXTERN_MODULE(WorkoutTimer, NSObject)
RCT_EXTERN_METHOD(sync:(double)start
                  end:(double)end
                  workout:(NSString *)workout
                  rest:(NSString *)rest
                  done:(NSString *)done
                  progress:(NSDictionary *)progress)
@end
