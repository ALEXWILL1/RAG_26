import { motion, useReducedMotion } from "motion/react";

const topics =
  "Cari lowongan   ·   Review CV ATS   ·   Latihan wawancara   ·   Arah karier   ·   ";

export default function TopicDivider() {
  const reduceMotion = useReducedMotion();

  return (
    <div className="topic-divider" aria-hidden="true">
      <motion.div
        className="topic-divider-track"
        initial={false}
        animate={{ x: reduceMotion ? "0%" : ["0%", "-50%"] }}
        transition={{ duration: 72, ease: "linear", repeat: Infinity }}
      >
        <span>{topics.repeat(4)}</span>
        <span>{topics.repeat(4)}</span>
      </motion.div>
    </div>
  );
}