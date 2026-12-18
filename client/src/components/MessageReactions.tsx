import { MdOutlineAddReaction } from 'react-icons/md';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '~/components/ui/dropdown-menu';
import type { Reaction } from '~/types';

// Must match REACTION_EMOJIS on the server: it refuses anything else
export const REACTION_EMOJIS = ['👍', '❤️', '😂', '😮', '😢', '🙏'];

/** What my next tap on `emoji` should do: tapping the reaction I already have removes it */
export const nextReaction = (mine: string | undefined, emoji: string) => (mine === emoji ? null : emoji);

const groupByEmoji = (reactions: Reaction[]) => {
	const groups = new Map<string, number>();
	for (const r of reactions) groups.set(r.emoji, (groups.get(r.emoji) || 0) + 1);
	return [...groups];
};

interface ButtonProps {
	mine?: string;
	onReact: (emoji: string | null) => void;
}

/** The small smiley next to a bubble: shows on hover (always on touch screens) and opens the six emojis */
export const ReactionPicker = ({ mine, onReact }: ButtonProps) => (
	<DropdownMenu>
		<DropdownMenuTrigger asChild>
			<button
				type='button'
				aria-label='React to this message'
				title='React'
				className='flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full text-gray-400 opacity-0 transition hover:bg-purple-50 hover:text-purple-700 focus-visible:opacity-100 group-hover:opacity-100 data-[state=open]:opacity-100 [@media(hover:none)]:opacity-100'
			>
				<MdOutlineAddReaction size={18} />
			</button>
		</DropdownMenuTrigger>
		<DropdownMenuContent side='top' align='center' className='flex w-auto gap-0.5 rounded-full border-gray-200 p-1 shadow-lg'>
			{REACTION_EMOJIS.map((emoji) => (
				<DropdownMenuItem
					key={emoji}
					aria-label={mine === emoji ? `Remove ${emoji} reaction` : `React with ${emoji}`}
					onSelect={() => onReact(nextReaction(mine, emoji))}
					className={`h-9 w-9 cursor-pointer justify-center rounded-full p-0 text-xl focus:bg-purple-50 ${mine === emoji ? 'bg-purple-100' : ''}`}
				>
					{emoji}
				</DropdownMenuItem>
			))}
		</DropdownMenuContent>
	</DropdownMenu>
);

interface ChipsProps extends ButtonProps {
	reactions: Reaction[];
	alignRight: boolean;
}

/** The reactions under a bubble with their counts; mine is highlighted and a tap on a chip adds, switches or removes my reaction */
export const ReactionChips = ({ reactions, mine, onReact, alignRight }: ChipsProps) => {
	if (!reactions.length) return null;
	return (
		<div className={`relative z-10 -mt-1.5 flex flex-wrap gap-1 px-2 ${alignRight ? 'justify-end' : 'justify-start'}`}>
			{groupByEmoji(reactions).map(([emoji, count]) => (
				<button
					key={emoji}
					type='button'
					aria-pressed={mine === emoji}
					aria-label={`${emoji} ${count}`}
					onClick={() => onReact(nextReaction(mine, emoji))}
					className={`flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-xs shadow-sm ${
						mine === emoji ? 'border-purple-300 bg-purple-100 text-purple-900' : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
					}`}
				>
					<span>{emoji}</span>
					<span className='font-medium'>{count}</span>
				</button>
			))}
		</div>
	);
};
