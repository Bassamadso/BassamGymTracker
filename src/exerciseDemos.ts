import type { ImageSourcePropType } from 'react-native';
import { catalogId } from './exerciseData';
import type { Exercise } from './types';

interface Demo {
  gif: ImageSourcePropType;
  poster: ImageSourcePropType;
  sourceUrl: string;
}

// Metro resolves local images at build time. Keep these literal paths in sync
// with the source and license information in assets/demos/NOTICE.md.
const demos: Record<string, Demo> = {
  'db-Barbell_Bench_Press_-_Medium_Grip': {
    gif: require('../assets/demos/barbell_bench_press_medium_grip.gif'),
    poster: require('../assets/demos/barbell_bench_press_medium_grip_poster.jpg'),
    sourceUrl:
      'https://wger.de/media/exercise-video/73/cecd0535-c81e-4b13-a3bf-a54aeb6e784f.mp4',
  },
  'db-Barbell_Curl': {
    gif: require('../assets/demos/barbell_curl.gif'),
    poster: require('../assets/demos/barbell_curl_poster.jpg'),
    sourceUrl:
      'https://wger.de/media/exercise-video/91/116bd377-03f1-4cbb-b766-0e7b71fedc77.mp4',
  },
  'db-Barbell_Deadlift': {
    gif: require('../assets/demos/barbell_deadlift.gif'),
    poster: require('../assets/demos/barbell_deadlift_poster.jpg'),
    sourceUrl:
      'https://wger.de/media/exercise-video/184/264851ae-0fa3-4ff8-9f55-4208c7fe1f2d.mp4',
  },
  'db-Barbell_Hip_Thrust': {
    gif: require('../assets/demos/barbell_hip_thrust.gif'),
    poster: require('../assets/demos/barbell_hip_thrust_poster.jpg'),
    sourceUrl:
      'https://wger.de/media/exercise-video/294/c6cf78b8-25b8-4afe-854b-6d29af10fcc9.mp4',
  },
  'db-Barbell_Incline_Bench_Press_-_Medium_Grip': {
    gif: require('../assets/demos/barbell_incline_bench_press_medium_grip.gif'),
    poster: require('../assets/demos/barbell_incline_bench_press_medium_grip_poster.jpg'),
    sourceUrl:
      'https://wger.de/media/exercise-video/538/1add5513-4c51-49d1-affe-e8ccfc6a4526.mp4',
  },
  'db-Barbell_Lunge': {
    gif: require('../assets/demos/barbell_lunge.gif'),
    poster: require('../assets/demos/barbell_lunge_poster.jpg'),
    sourceUrl:
      'https://wger.de/media/exercise-video/46/c029b425-3331-480e-9c40-a68a7fc39c15.mp4',
  },
  'db-Barbell_Shoulder_Press': {
    gif: require('../assets/demos/barbell_shoulder_press.gif'),
    poster: require('../assets/demos/barbell_shoulder_press_poster.jpg'),
    sourceUrl:
      'https://wger.de/media/exercise-video/566/7e0d9484-1226-486c-9c57-990fac0e258a.mp4',
  },
  'db-Barbell_Squat': {
    gif: require('../assets/demos/barbell_squat.gif'),
    poster: require('../assets/demos/barbell_squat_poster.jpg'),
    sourceUrl:
      'https://wger.de/media/exercise-video/615/341081aa-218d-4011-8e71-fe3ffde3a20e.mp4',
  },
  'db-Bent_Over_Barbell_Row': {
    gif: require('../assets/demos/bent_over_barbell_row.gif'),
    poster: require('../assets/demos/bent_over_barbell_row_poster.jpg'),
    sourceUrl:
      'https://wger.de/media/exercise-video/83/12124ca7-a180-47df-b7a8-98a5f0b6dd3d.mp4',
  },
  'db-Bent_Over_Two-Dumbbell_Row_With_Palms_In': {
    gif: require('../assets/demos/bent_over_two_dumbbell_row_with_palms_in.gif'),
    poster: require('../assets/demos/bent_over_two_dumbbell_row_with_palms_in_poster.jpg'),
    sourceUrl:
      'https://wger.de/media/exercise-video/2669/812acc12-bc73-4fed-b00f-732c43dcf369.mp4',
  },
  'db-Bent-Arm_Dumbbell_Pullover': {
    gif: require('../assets/demos/bent_arm_dumbbell_pullover.gif'),
    poster: require('../assets/demos/bent_arm_dumbbell_pullover_poster.jpg'),
    sourceUrl:
      'https://wger.de/media/exercise-video/161/3d9b72f6-22da-49f1-93eb-3d09ba7070e4.mp4',
  },
  'db-Cable_Crossover': {
    gif: require('../assets/demos/cable_crossover.gif'),
    poster: require('../assets/demos/cable_crossover_poster.jpg'),
    sourceUrl:
      'https://wger.de/media/exercise-video/1691/d6f679ac-5ab1-489b-97e5-2425d4606698.MP4',
  },
  'db-Dips_-_Triceps_Version': {
    gif: require('../assets/demos/dips_triceps_version.gif'),
    poster: require('../assets/demos/dips_triceps_version_poster.jpg'),
    sourceUrl:
      'https://wger.de/media/exercise-video/194/7bd969ea-a602-420b-ab92-607388f2f91b.mp4',
  },
  'db-Dumbbell_Bench_Press': {
    gif: require('../assets/demos/dumbbell_bench_press.gif'),
    poster: require('../assets/demos/dumbbell_bench_press_poster.jpg'),
    sourceUrl:
      'https://wger.de/media/exercise-video/75/9b11376f-ba10-4e74-b43d-fd22a077e960.mp4',
  },
  'db-Dumbbell_Bicep_Curl': {
    gif: require('../assets/demos/dumbbell_bicep_curl.gif'),
    poster: require('../assets/demos/dumbbell_bicep_curl_poster.jpg'),
    sourceUrl:
      'https://wger.de/media/exercise-video/92/4b2bd6aa-6104-48c1-a7db-4a333dc2aff0.mp4',
  },
  'db-Dumbbell_Flyes': {
    gif: require('../assets/demos/dumbbell_flyes.gif'),
    poster: require('../assets/demos/dumbbell_flyes_poster.jpg'),
    sourceUrl:
      'https://wger.de/media/exercise-video/238/8b5935a2-0cfb-4579-9e8f-40b6218d1d25.MP4',
  },
  'db-Dumbbell_Lunges': {
    gif: require('../assets/demos/dumbbell_lunges.gif'),
    poster: require('../assets/demos/dumbbell_lunges_poster.jpg'),
    sourceUrl:
      'https://wger.de/media/exercise-video/205/93b5f6bd-bddc-4a47-9a7c-f1be45c52b1c.mp4',
  },
  'db-Dumbbell_Shoulder_Press': {
    gif: require('../assets/demos/dumbbell_shoulder_press.gif'),
    poster: require('../assets/demos/dumbbell_shoulder_press_poster.jpg'),
    sourceUrl:
      'https://wger.de/media/exercise-video/567/f8d771f9-492f-4743-a45d-747a3ef735ae.mp4',
  },
  'db-Dumbbell_Shrug': {
    gif: require('../assets/demos/dumbbell_shrug.gif'),
    poster: require('../assets/demos/dumbbell_shrug_poster.jpg'),
    sourceUrl:
      'https://wger.de/media/exercise-video/572/06aa0297-4619-45d5-bc25-90cce4979d1a.mp4',
  },
  'db-EZ-Bar_Skullcrusher': {
    gif: require('../assets/demos/ez_bar_skullcrusher.gif'),
    poster: require('../assets/demos/ez_bar_skullcrusher_poster.jpg'),
    sourceUrl:
      'https://wger.de/media/exercise-video/246/0f5dd0d2-6c1e-4482-bdd5-6d4532e2e64d.mp4',
  },
  'db-Face_Pull': {
    gif: require('../assets/demos/face_pull.gif'),
    poster: require('../assets/demos/face_pull_poster.jpg'),
    sourceUrl:
      'https://wger.de/media/exercise-video/222/8cce1853-e034-4953-8c41-0ba52b4442e7.mp4',
  },
  'db-Front_Two-Dumbbell_Raise': {
    gif: require('../assets/demos/front_two_dumbbell_raise.gif'),
    poster: require('../assets/demos/front_two_dumbbell_raise_poster.jpg'),
    sourceUrl:
      'https://wger.de/media/exercise-video/256/3883f9b7-fa88-40b5-8d55-8e30b4c7da73.mp4',
  },
  'db-Hammer_Curls': {
    gif: require('../assets/demos/hammer_curls.gif'),
    poster: require('../assets/demos/hammer_curls_poster.jpg'),
    sourceUrl:
      'https://wger.de/media/exercise-video/272/90caa959-13da-4620-94cb-d99212158bb8.mp4',
  },
  'db-Incline_Dumbbell_Press': {
    gif: require('../assets/demos/incline_dumbbell_press.gif'),
    poster: require('../assets/demos/incline_dumbbell_press_poster.jpg'),
    sourceUrl:
      'https://wger.de/media/exercise-video/537/e8987644-a057-43e4-a404-b9794dfe23ad.mp4',
  },
  'db-Leg_Press': {
    gif: require('../assets/demos/leg_press.gif'),
    poster: require('../assets/demos/leg_press_poster.jpg'),
    sourceUrl:
      'https://wger.de/media/exercise-video/371/ead7ed04-41e9-46f2-86c4-72694229ba72.mp4',
  },
  'db-Low_Cable_Crossover': {
    gif: require('../assets/demos/low_cable_crossover.gif'),
    poster: require('../assets/demos/low_cable_crossover_poster.jpg'),
    sourceUrl:
      'https://wger.de/media/exercise-video/1270/ba908bfe-ce54-4d14-be88-f5f5827761f0.MP4',
  },
  'db-Lying_Dumbbell_Tricep_Extension': {
    gif: require('../assets/demos/lying_dumbbell_tricep_extension.gif'),
    poster: require('../assets/demos/lying_dumbbell_tricep_extension_poster.jpg'),
    sourceUrl:
      'https://wger.de/media/exercise-video/245/dc3e5939-7f95-44a1-8329-a62941d04a84.MP4',
  },
  'db-Lying_Leg_Curls': {
    gif: require('../assets/demos/lying_leg_curls.gif'),
    poster: require('../assets/demos/lying_leg_curls_poster.jpg'),
    sourceUrl:
      'https://wger.de/media/exercise-video/365/38db5fc0-9bbc-4747-bb97-aed6d9d9e999.mp4',
  },
  'db-One_Arm_Dumbbell_Preacher_Curl': {
    gif: require('../assets/demos/one_arm_dumbbell_preacher_curl.gif'),
    poster: require('../assets/demos/one_arm_dumbbell_preacher_curl_poster.jpg'),
    sourceUrl:
      'https://wger.de/media/exercise-video/584/b9e771b9-0a63-4157-9aa2-6c3ccbeccfc3.mp4',
  },
  'db-One-Arm_Dumbbell_Row': {
    gif: require('../assets/demos/one_arm_dumbbell_row.gif'),
    poster: require('../assets/demos/one_arm_dumbbell_row_poster.jpg'),
    sourceUrl:
      'https://wger.de/media/exercise-video/81/e77555c7-8165-44c9-904d-2007471d8232.mp4',
  },
  'db-Preacher_Curl': {
    gif: require('../assets/demos/preacher_curl.gif'),
    poster: require('../assets/demos/preacher_curl_poster.jpg'),
    sourceUrl:
      'https://wger.de/media/exercise-video/465/be212721-5167-4a2f-9a16-70d8a8c5aec7.mp4',
  },
  'db-Pullups': {
    gif: require('../assets/demos/pullups.gif'),
    poster: require('../assets/demos/pullups_poster.jpg'),
    sourceUrl:
      'https://wger.de/media/exercise-video/475/11ab2a25-ca6b-481f-9161-1043c17e2534.mp4',
  },
  'db-Romanian_Deadlift': {
    gif: require('../assets/demos/romanian_deadlift.gif'),
    poster: require('../assets/demos/romanian_deadlift_poster.jpg'),
    sourceUrl:
      'https://wger.de/media/exercise-video/507/d665fe2c-ffc7-4479-af26-39a579593fa2.mp4',
  },
  'db-Seated_Cable_Rows': {
    gif: require('../assets/demos/seated_cable_rows.gif'),
    poster: require('../assets/demos/seated_cable_rows_poster.jpg'),
    sourceUrl:
      'https://wger.de/media/exercise-video/1117/164a6d0d-dacf-44f3-81f1-8e74a35b0300.mp4',
  },
  'db-Seated_Calf_Raise': {
    gif: require('../assets/demos/seated_calf_raise.gif'),
    poster: require('../assets/demos/seated_calf_raise_poster.jpg'),
    sourceUrl:
      'https://wger.de/media/exercise-video/590/aced4d22-1d08-49a0-90e8-09b2c07b7f00.mp4',
  },
  'db-Seated_Leg_Curl': {
    gif: require('../assets/demos/seated_leg_curl.gif'),
    poster: require('../assets/demos/seated_leg_curl_poster.jpg'),
    sourceUrl:
      'https://wger.de/media/exercise-video/366/b230ec0b-1c08-4578-9d27-7e7fd5ff6392.mp4',
  },
  'db-Side_Lateral_Raise': {
    gif: require('../assets/demos/side_lateral_raise.gif'),
    poster: require('../assets/demos/side_lateral_raise_poster.jpg'),
    sourceUrl:
      'https://wger.de/media/exercise-video/348/db747ec0-6f38-4735-a0e4-5e5048a7536c.mp4',
  },
  'db-Smith_Machine_Squat': {
    gif: require('../assets/demos/smith_machine_squat.gif'),
    poster: require('../assets/demos/smith_machine_squat_poster.jpg'),
    sourceUrl:
      'https://wger.de/media/exercise-video/1747/7af1d939-4e91-40ad-85f0-07cd809597c9.mp4',
  },
  'db-Split_Squat_with_Dumbbells': {
    gif: require('../assets/demos/split_squat_with_dumbbells.gif'),
    poster: require('../assets/demos/split_squat_with_dumbbells_poster.jpg'),
    sourceUrl:
      'https://wger.de/media/exercise-video/1706/b49070e3-e460-4ad5-be17-fbcaa13ba6e9.mp4',
  },
  'db-Standing_Biceps_Cable_Curl': {
    gif: require('../assets/demos/standing_biceps_cable_curl.gif'),
    poster: require('../assets/demos/standing_biceps_cable_curl_poster.jpg'),
    sourceUrl:
      'https://wger.de/media/exercise-video/95/8294680f-3e56-4947-af14-9d66645dd8e2.MP4',
  },
  'db-Standing_Calf_Raises': {
    gif: require('../assets/demos/standing_calf_raises.gif'),
    poster: require('../assets/demos/standing_calf_raises_poster.jpg'),
    sourceUrl:
      'https://wger.de/media/exercise-video/622/53776e4d-a2f3-4042-b3c1-b0f2be2d99af.mp4',
  },
  'db-Standing_Military_Press': {
    gif: require('../assets/demos/standing_military_press.gif'),
    poster: require('../assets/demos/standing_military_press_poster.jpg'),
    sourceUrl:
      'https://wger.de/media/exercise-video/687/736a5e12-013b-4fdc-a053-c855757f706d.mp4',
  },
  'db-Straight-Arm_Pulldown': {
    gif: require('../assets/demos/straight_arm_pulldown.gif'),
    poster: require('../assets/demos/straight_arm_pulldown_poster.jpg'),
    sourceUrl:
      'https://wger.de/media/exercise-video/1726/5225e2d2-7491-46d6-8fe4-935dadee9342.mp4',
  },
  'db-Sumo_Deadlift': {
    gif: require('../assets/demos/sumo_deadlift.gif'),
    poster: require('../assets/demos/sumo_deadlift_poster.jpg'),
    sourceUrl:
      'https://wger.de/media/exercise-video/630/f5e3c55a-d660-446d-90ae-692b07cfaec0.mp4',
  },
  'db-Tricep_Dumbbell_Kickback': {
    gif: require('../assets/demos/tricep_dumbbell_kickback.gif'),
    poster: require('../assets/demos/tricep_dumbbell_kickback_poster.jpg'),
    sourceUrl:
      'https://wger.de/media/exercise-video/655/ccc244f4-5963-40f0-9135-b215c3b173cb.mp4',
  },
  'db-Triceps_Pushdown': {
    gif: require('../assets/demos/triceps_pushdown.gif'),
    poster: require('../assets/demos/triceps_pushdown_poster.jpg'),
    sourceUrl:
      'https://wger.de/media/exercise-video/660/be6eded8-0bbb-4590-8240-07fc3f1fee36.MP4',
  },
  'db-Triceps_Pushdown_-_Rope_Attachment': {
    gif: require('../assets/demos/triceps_pushdown_rope_attachment.gif'),
    poster: require('../assets/demos/triceps_pushdown_rope_attachment_poster.jpg'),
    sourceUrl:
      'https://wger.de/media/exercise-video/1900/007caf9d-6be0-4e9e-8b72-577a666d23e5.MP4',
  },
  'db-Wide-Grip_Lat_Pulldown': {
    gif: require('../assets/demos/wide_grip_lat_pulldown.gif'),
    poster: require('../assets/demos/wide_grip_lat_pulldown_poster.jpg'),
    sourceUrl:
      'https://wger.de/media/exercise-video/355/f4e760e3-bc34-4aa1-a1b4-650a07338377.mp4',
  },
};

export function exerciseDemo(
  exercise: Pick<Exercise, 'id' | 'name'> | null | undefined,
): Demo | undefined {
  const id = exercise && catalogId(exercise);
  return id ? demos[id] : undefined;
}
