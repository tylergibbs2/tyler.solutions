# Chicago office artwork

The scene runs directly from the static site. No asset build is needed.

## Layout

Edit the two rectangles for a prop in `js/scene.js`. Each uses the left and top coordinates followed by width and height in artwork pixels. The desktop canvas is 1672 × 941 and the mobile canvas is 910 × 1728. The portrait layout applies through a viewport ratio of 13/10. Keep this breakpoint in sync in scene.js, weather.js and office.css. The CSS scales the layers uniformly and crops the edges around a vertical anchor near the desk. The order of entries in each layout controls which props cover others.

For a temporary placement preview, open the homepage in a desktop browser and run this in the developer console.

```js
officeLayers.move("coffee", 700, 660)
```

This moves the cup, steam and button together. The change lasts until refresh. The visitor interface has no dragging or moving click targets.

## Artwork

- The desktop and mobile folders under `img/scene` contain separate WebP layers. The city includes the buildings, sky, river and elevated tracks. Its window grid is a separate transparent image. The room includes the wall and floor.
- The plants, books and shelf use shared sprites. The right trailing vine mirrors the left. The pass and train are in `img/`.
- Replace an object by saving a transparent WebP under the same name. For a new decoration, add a rectangle with the same key to both layouts and supply matching files or add a shared mapping. Small objects like the pen on the open notebook are part of their parent sprite.
- Buttons in `index.html` use a class matching the sprite name. Their position and size are derived from the art. The lamp and mug use relative anchors in `js/loop.js`.
- The sky canvas is behind the exterior effects canvas. Both sit behind the room and furniture. The lighting canvas is above the objects. The rain, snow, leaves and stars are drawn in `js/weather.js`. If replacing the city, update the sun coordinates and radius, rail height and car height in the corresponding layout.
