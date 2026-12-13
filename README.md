# timconraddotorg
Main timconrad.org website

## Updating A Night Out

GitHub Pages serves the Godot web export at [/vibes/anightout/](https://timconrad.org/vibes/anightout/).
After exporting a new version in the sibling anightout project, run this from the site repository root.

```sh
cp ../anightout/app/export/index.html ../anightout/app/export/settings.json vibes/anightout/
```

Commit and push both files to main. The game loads settings.json relative to its page.

## Updating Strudel Studio

The [Vibes studio](https://timconrad.org/vibes/strudeo-studio/) mirrors the [standalone browser build](https://github.com/timconradinc/strudel-studio/tree/main/web/dist). From the site repository root with a sibling studio checkout, run

```sh
cp -R ../strudel-studio/web/dist/. vibes/strudeo-studio/
diff -qr ../strudel-studio/web/dist vibes/strudeo-studio
```

Commit the updated files to main. Keep the relative script and font paths intact.

## Updating Street Hustle

Copy the six browser files from the [game repository](https://github.com/timconradinc/streethustle) into `vibes/streethustle/`. From this site root with the game checked out at ../streethustle/app, run

```sh
cp ../streethustle/app/{index.html,style.css,game.js,art.js,ui.js,settings.json} vibes/streethustle/
```

Open `/vibes/streethustle/?self-test` to check trading, travel and the status display before pushing.
