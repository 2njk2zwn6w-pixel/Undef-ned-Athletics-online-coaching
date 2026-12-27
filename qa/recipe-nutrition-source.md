# Bundled recipe nutrition and imagery (staging)

Nutrition values are derived from the USDA Agricultural Research Service FoodData Central SR Legacy (April 2018) downloadable CSV release, retrieved 2026-12-27:
https://fdc.nal.usda.gov/fdc-datasets/FoodData_Central_sr_legacy_food_csv_2018-04.zip

The small bundled `mobile/src/recipe-nutrients.json` contains 41 selected food records, each retaining the exact FoodData Central ID, description and values per 100 g for nutrients 1008 (Energy kcal), 1003 (Protein g), 1005 (Carbohydrate by difference g), and 1004 (Total lipid g). The values are read directly from the downloaded CSV, including zero-nutrient water. No full dataset is bundled.

For gram units, grams per unit is 1. For milk and kefir millilitres, the USDA cup weights (244 g and 243 g) divided by a nominal 240 mL cup are used. For whole items, representative edible weights from the USDA portion records are 118 g medium banana, 182 g medium apple, 50 g large egg, and 48 g juice from one lemon; oil uses 4.5 g per teaspoon. White cheese uses feta as a reference and plain low-fat kefir uses the available representative low-fat plain kefir record. Branded products, actual weights, cooking losses and composition vary.

Each ingredient contribution is per-100-g nutrient value × ingredient amount × grams per unit × selected servings ÷ recipe base servings ÷ 100. Calculations are not a prescribed diet, not medical advice and not laboratory measurements. Display energy rounded to whole kcal and macro grams to one decimal. Photos are generated illustrative food photographs (one uniquely matched bundled JPEG per recipe), not photos of the exact measured portions.

All 16 asset IDs must match recipe IDs, and nutrition totals must be finite and proportional. UI tests check loaded image and macro recalculation, including offline Android access.
