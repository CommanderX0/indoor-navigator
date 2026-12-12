# Bibliotheca Alexandrina — E Level schematic redraw

## Source used

The Library's official public directory lists the E-level map in English, Arabic and French. The linked PDF is the `E - Plan (update 2021)` document. Its first page shows the public E-level reading area, the facility symbols and the call-number zones. The drawing is an isometric visitor guide, not a dimensioned CAD or architectural drawing.

- Official floor-plan directory: https://www.bibalex.org/Libraries/Presentation/Static/11publication.aspx
- Official E-level PDF: https://www.bibalex.org/Libraries/Presentation/Publications/E%20-%20Plan%20(update%202021).pdf
- Official accessibility FAQ: https://www.bibalex.org/en/page/faq
- Main reading halls overview: https://www.bibalex.org/Libraries/Presentation/Static/156b0.aspx

## What is now shown in Darb

Darb now selects a dedicated map asset, `public/data/bibalex-e-level.svg`, when the venue slug is `bibalex-e-pilot`. This is an original simplified vector redraw in a top-down schematic style, not the generic demo-building map and not a direct copy of the PDF artwork. It reflects the relative arrangement of the facility labels and book-collection zones shown in the published E-level illustration. The app overlays its interactive location markers and calculated route on this drawing.

The map contains 20 selectable labels: eight services/facilities (reference desk, library catalog, printer, Taha Hussein Library, Special Needs Library, Internet Archive, study rooms and emergency exit) and the 12 collection designations carried as 11 visible shelf groups, with 893 and 894 represented as separate selectable categories sharing the same source-labeled zone.

The graph contains 38 nodes and 47 schematic walking links. Its corridors are inferred for demonstration from the public illustration and the placement of the labels; they are not verified walkable centerlines. Edge weights are drawing units, not metres. Darb suppresses distance/time estimates, disables the accessible-route control and disables obstacle reports for this venue. Route results are labelled as schematic.

## What this map is not

This is **not yet an operational indoor-navigation map**. The source PDF does not provide measured coordinates, a scale, aisle widths, door locations, corridor centerlines, public/restricted boundaries, lift landings or current closures. The vector redraw is a visual interpretation of an isometric directory illustration. Its approximate geometry is useful to demonstrate how Darb will look and behave, but it must not be used to direct real visitors.

## Import or refresh the map in a local Darb database

The application's SQLite database is kept outside the project folder. Replacing the project files does not automatically overwrite an existing venue record. After extracting the updated project, open CMD in the project's main folder and run:

```cmd
npm run import:bibalex
```

The importer updates the venue whose slug is `bibalex-e-pilot`; it does not create a new repository or reset the rest of the database. Restart Darb and refresh the browser. If the old venue is selected, switch away and select it again, or clear the selected building in the browser only if needed.

## Before any real-world use

1. Obtain written permission from the Bibliotheca Alexandrina to use its name, current visitor information, and any floor-plan assets or derived map in a public service. Public availability of the PDF is not a redistribution licence.
2. Ask the Library's facilities and accessibility teams for an approved, current, dimensioned plan and a contact to accompany the survey.
3. Survey the actual public paths: entrances, doors, shelf aisles, desk positions, lift landings, ramps, accessible facilities, closures and emergency exits. Do not infer lift positions from the fact that lifts exist.
4. Replace the illustrative graph with measured aisle centerlines and validated connections. Establish real distances only from a scale or survey.
5. Verify every route in both directions with staff and representative users, including people with mobility and vision disabilities.
6. Keep accessible routing, obstacle reporting, distances and time estimates disabled until those checks are complete and signed off.

## Attribution

The facility names and collection designations are transcribed from the Bibliotheca Alexandrina's public E-level visitor guide: **Bibliotheca Alexandrina, E Level Plan (update 2021)**. The SVG is an independent schematic redraw for a software prototype. The project does not claim endorsement by or affiliation with the Library.
