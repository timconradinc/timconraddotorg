# timconraddotorg
Main timconrad.org website

## Updating A Night Out

GitHub Pages serves the Godot web export at [/vibes/anightout/](https://timconrad.org/vibes/anightout/).
After exporting a new version in the sibling anightout project, run this from the site repository root.

```sh
cp ../anightout/app/export/index.html ../anightout/app/export/settings.json vibes/anightout/
```

Commit and push both files to main. The game loads settings.json relative to its page.
