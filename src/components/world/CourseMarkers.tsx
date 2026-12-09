import { useMemo } from 'react';
import { COURSE, COURSE_SECTIONS } from '../../config/course';
import { WORLD } from '../../config/world';

const HALF = COURSE.platform.width / 2;

/**
 * Colour-coded arches at every section boundary plus a start banner. Pure
 * geometry: no textures, no fonts, one cheap arch per section. This is what
 * makes the five sections read as one course instead of five test rooms.
 */
export function CourseMarkers() {
  const arches = useMemo(
    () =>
      COURSE_SECTIONS.map((section) => ({
        section,
        z: section.startZ,
        // The first section starts at the spawn line.
        height: section.section === 1 ? 9 : 7.4,
      })),
    [],
  );

  return (
    <group>
      {arches.map(({ section, z, height }) => (
        <group key={section.id} position={[0, 0, z]}>
          {[-HALF + 1.2, HALF - 1.2].map((x) => (
            <group key={x} position={[x, 0, 0]}>
              <mesh position={[0, height / 2, 0]} castShadow receiveShadow>
                <boxGeometry args={[1.4, height, 1.4]} />
                <meshStandardMaterial color="#3a4663" roughness={0.7} metalness={0.3} />
              </mesh>
              <mesh position={[0, height - 1.1, 0.79]}>
                <boxGeometry args={[0.8, 1.2, 0.08]} />
                <meshStandardMaterial
                  color={section.accent}
                  emissive={section.accent}
                  emissiveIntensity={1.1}
                />
              </mesh>
            </group>
          ))}
          <mesh position={[0, height + 0.35, 0]} castShadow>
            <boxGeometry args={[COURSE.platform.width - 1.4, 0.9, 1.1]} />
            <meshStandardMaterial
              color={section.accent}
              emissive={section.accent}
              emissiveIntensity={0.28}
              roughness={0.5}
            />
          </mesh>
          {/* Forward chevrons under the arch */}
          {[0, 1, 2].map((index) => (
            <mesh
              key={index}
              position={[0, 0.06, -2.4 - index * 1.5]}
              rotation={[-Math.PI / 2, 0, 0]}
            >
              <planeGeometry args={[7 - index * 1.6, 0.9]} />
              <meshBasicMaterial
                color={section.accent}
                transparent
                opacity={0.5 - index * 0.12}
                depthWrite={false}
              />
            </mesh>
          ))}
        </group>
      ))}

      {/* Start line */}
      <mesh position={[0, 0.05, WORLD.spawn.z + 2]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[COURSE.platform.width, 2.4]} />
        <meshBasicMaterial color="#f8fafc" transparent opacity={0.55} depthWrite={false} />
      </mesh>

      {/* Finish approach stripes */}
      {[0, 1, 2].map((index) => (
        <mesh
          key={`finish-${index}`}
          position={[0, 0.05, COURSE.finishZ + 6 + index * 2.2]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <planeGeometry args={[COURSE.platform.width - 4, 0.75]} />
          <meshBasicMaterial color="#ffd24a" transparent opacity={0.45} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}
