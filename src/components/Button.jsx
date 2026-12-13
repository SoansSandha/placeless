import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';

const BASE =
  'rounded-full px-8 py-3 text-base font-medium transition-colors duration-200 cursor-pointer inline-flex items-center justify-center';

const VARIANTS = {
  primary: 'bg-[#533afd] text-white hover:bg-[#4434d4]',
  secondary: 'bg-white dark:bg-[#14163a] text-[#533afd] dark:text-[#b9b9f9] border-2 border-[#533afd] dark:border-[#665efd] hover:bg-[#f6f9fc] dark:hover:bg-[#1c1e54]',
  ghost: 'text-[#533afd] dark:text-[#b9b9f9] hover:bg-[#f6f9fc] dark:hover:bg-[#1c1e54]',
};

// A disabled button has to look like one: flat grey, no glow, no pointer. Before
// this, "Need 2 more players" looked exactly like a live "Start Game".
const DISABLED =
  'disabled:cursor-not-allowed disabled:bg-[#e3e8ee] disabled:text-[#64748d] disabled:border-transparent disabled:shadow-none dark:disabled:bg-[#2a2d5c] dark:disabled:text-[#8b95b8]';

const MOTION = {
  whileHover: { scale: 1.08, y: -2 },
  whileTap: { scale: 0.92 },
  transition: { type: 'spring', stiffness: 500, damping: 12 },
};

export function Button({ children, variant = 'primary', className = '', disabled = false, ...props }) {
  return (
    <motion.button
      // no hover lift or press on a button that can't be pressed
      whileHover={disabled ? undefined : MOTION.whileHover}
      whileTap={disabled ? undefined : MOTION.whileTap}
      transition={MOTION.transition}
      disabled={disabled}
      className={`${BASE} ${VARIANTS[variant]} ${DISABLED} ${className}`}
      {...props}
    >
      {children}
    </motion.button>
  );
}

const MotionLink = motion.create(Link);

// A link that looks like a Button. Use it instead of a <Button> inside a <Link>:
// that nesting is invalid HTML and gives keyboard users two tab stops per action.
export function ButtonLink({ children, variant = 'primary', className = '', ...props }) {
  return (
    <MotionLink {...MOTION} className={`${BASE} ${VARIANTS[variant]} ${className}`} {...props}>
      {children}
    </MotionLink>
  );
}
