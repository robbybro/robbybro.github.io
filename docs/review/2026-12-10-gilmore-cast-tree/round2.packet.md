# Round two packet: round-one claims on the 3D drawing, unattributed, shuffled (2026-12-10, commit e06ad9a)

1. With "Only movies with two or more cast members" on and the 40-cast-member cap active (for example `?bar=25&eps=1`), the drawing includes movies with a single drawn cast member, because sharedness is judged before the cap.
2. At 390 px a tap's result is off screen: the details start about 600 px below the stage, under the buttons, the key and a select; nothing scrolls to or focuses them.
3. The touch hint with the switch off says "Pinch to zoom", but with `touch-action: auto` a pinch zooms the page, not the drawing.
4. At 1 episode the page says "Showing 40 of 364 cast members … 330 cast members have no movie at this setting"; 364 counts only cast members with a hit and the 330 are a separate group, so the numbers cannot be reconciled by the reader.
5. At the phone Reset view 2 of 75 movie titles show and movies are 4 to 22 px across, so the owner's ask to see the movies is not met without a tap per person.
6. "18 cast members have no movie at this setting" is followed by a link to the top of the lists, not to those 18; when guests are among them the lists do not show them at all.
7. "Show 40 more" re-lays out every group; handler time grows to about 0.9 s per press (2.8 s at 4 times CPU throttle), and the same layout runs on every resize.
8. Once the view is turned or tilted, labels overlap a neighboring cube by up to 4.6 px or sit up to 5.5 px from their body; the placer and its tests model a cube as an ellipse and test only the Reset view.
9. The browser size test reads a value derived from the data (`inspect().r`), so halving the drawn sphere radius leaves every test passing.
10. The size key is about 800 px below the stage at 390 px and its $100 million circle is 4 px, so size cannot be decoded where it is read.
11. In dense spots a label cannot be paired with its body: "Avengers: Infinity War" and "Avengers: Endgame" beside two touching circles; titles printed over other circles.
12. In the stopped-drawing state the switch and the zoom, turn and tilt buttons still look live.
13. In dense clusters several bodies sit within the 22 px tap radius and the reader cannot tell which will be selected.
14. The capture `07-sookie-selected-1280.png` shows a stage about 688 px wide with labels clipped at both edges, unlike the 880 px stage in the other 1280 px captures.
15. "Select a circle for details." is wrong for cast members, which are drawn as cubes.
16. "setting" is used for two different controls and reads as a third thing.
17. The summary above the drawing is about 60 words and repeats the key's lead sentence.
18. "The drawing stopped. Reload the page to draw it again." sits beside a "Try again" button that rebuilds without a reload: two instructions for one fault.
19. The "Go to a cast member" select opens on a blank first option.
20. "All cubes are the same size." uses a builder word, and "starting zoom" names no control.
