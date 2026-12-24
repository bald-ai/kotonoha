# Play it with him: a brief

**In one line.** かるた, the card game of the Japanese New Year, with the words of her own climb, for two people at one screen. (Idea 7 of `bigger.md`. Nothing here is built.)

**True.** In *iroha karuta* the cards with pictures lie on the tatami, somebody reads a sentence, and whoever slaps the right card first may keep it. A slap on the wrong card is called おてつき. Families play it at New Year. We have no voices, so our reader is a big card that turns over in the middle of the upper edge.

## How it is played
1. **The table.** Tatami, evening light, twelve cards face up in three rows, slightly crooked. On the left edge a red cushion (she), on the right a blue one (he). The paper fox sits at the top and turns over the reader's card.
2. **Round one, the easy way:** the reader shows a **picture** (rain), on the table lie **signs** (雨). **Round two, the real way:** the reader shows a word, 雨 or あめ, on the table lie pictures. あめ fits two cards, the rain and the sweet, and both are right: whoever sees that first gets both.
3. **First the slap, then the card.** Whoever knows it slaps his cushion, はい！ and has three seconds for the card. So it does not matter whose finger is on the glass. *Tablet:* two thumbs on two cushions. *Laptop:* the keys **A** and **L**, or she uses the mouse and he any key. (Not Shift: five times Shift opens a window in Windows.)
4. **Wrong card:** おてつき. The fox takes one card off his pile, looks at it for a long time, and lays it back on the table.
5. **He probably cannot read Japanese, and that is the fun of it.** In her second week she beats him, 11 to 1. A small switch, *Help him a little*, shows him the sounds under the signs. She also has a switch: *Only kana*.
6. **End.** Both bow. The piles are counted, card by card, with a small drum. The winner may stamp the other one's paper forehead (the seal of the notebook, 勝 or a fox). *Again?* is always the first button. No table of results, no record.
7. **Alone:** against the fox. It is slow and honest, except when the card with the hen is out.

## Which cards
Her confirmed words that have a picture and are not かな alone: from the end of Act II she has more than forty. Never one she has not met. **Before the end the cards 手, 紙 and everything with てがみ stay in the box.**
One hidden pair: 大 and the small stone. It is the only card that jumps by itself when it is called.

## What exists
Ink signs at any size (`inkGlyph`), paper and wood of the notebook, pictures: motifs of the prints (`src/ui/print/motifs.ts`), cut-outs of III-2 and III-4 (`drawCut`), puppets of II-3 (`theatre/svg.ts`); words with meaning, reading and the place where she found them (`words.ts`, `kanji.ts`, `lexicon`); homophones (`echo.ts`); all sounds; `desk.ts` for keys and dialogs.

## What is new
- `src/ui/karuta/rules.ts`, pure and tested: `deal(words, seed)` (12 cards, no two that could be confused unless both count), `slap(side, t)`, `take(card)`, penalty, end; two slaps in the same frame: it belongs to nobody, both pull, the card tears, laughter, new card.
- `pictures.ts`: one picture per word on a small canvas. About 60 for the first box, most of them put together from what exists; whoever has none shows its print from the world or stays out.
- `table.ts`: the screen, a DOM page like the printer's table, 60 frames, nothing moves while nobody plays.
- The way in: notebook, page *Cards*, from the end of Act II; and on the cover after the end: **Play with somebody**.

## First playable step
Six cards with 山 川 木 火 水 月, picture above, keys A and L, no fox, no bow. One evening. Two of us play it ten times: does one want to play again? If not, stop here.

## For the language lead
はじめ！ (begin) · はい！ (the slap) · おてつき！ · もう いちど (again) · おねがいします before and ありがとうございました after the bow · かち / まけ or 勝 on the stamp · which of her words are true homophones (あめ, はし, かみ, はな, ひ, き) and which pictures belong to them. Is "the real way" (words read, pictures on the floor) described rightly?
Lines for the story keeper: `kar.title` *Cards for two* · `kar.how` *A card turns over. Slap your cushion, then take the one that belongs to it.* · `kar.fox` *The fox plays, too. It is not very good. It would like you to say nothing.*

## Done when
Two people who have never seen it play a round without a word from us, on a tablet and on a laptop · nobody can win by slapping all the time (three wrong slaps, and the fox sits down on your cushion for one card) · all cards can be told apart at 9 cm width · forty words, five rounds, no picture twice in a row · it is loud, short, and one asks for it again.
