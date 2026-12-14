---
id: valores-q
titulo: Valores q
titulo_en: q-values
alias:
  - valor q
  - q-valores
  - método de Storey
modulo: 6
submodulo: '6.5'
orden: 10
nivel: avanzado
prerrequisitos:
  - procedimiento-de-benjamini-hochberg
etiquetas:
  - inferencia
  - comparaciones múltiples
  - FDR
  - proporción de nulas
resumen: >
  El valor q de una prueba es la menor FDR con la que se la declararía descubrimiento. El método de Storey
  estima la proporción de nulas verdaderas con el piso del histograma de valores p y gana potencia frente a BH.
formula: 'q_{(i)} = \hat{\pi}_0\,\min_{j \ge i}\frac{m\,p_{(j)}}{j},\qquad \hat{\pi}_0 = \frac{\#\{p_i > \lambda\}}{m\,(1 - \lambda)}'
visualizacion:
  componente: MultipleTestingGrid
  parametros:
    modo: qvalores
    pruebas: 1000
    nulas: 0.8
    efecto: 3
referencias:
  - clave: hastie-esl
  - clave: murphy
publicado: true
---

## Intuición

El valor p de una prueba dice cuán sorprendente sería su resultado bajo la nula. Cuando hay miles de pruebas interesa otra pregunta: si declaro descubrimientos todas las pruebas al menos tan significativas como esta, ¿qué proporción de falsos descubrimientos espero? Esa cantidad, el **valor q**, se lee como un valor p pero en la escala de la FDR.

Benjamini-Hochberg actúa como si todas las nulas pudieran ser verdaderas. Si el histograma de valores p muestra un piso plano, formado por las nulas verdaderas, más un pico cerca de cero, formado por los efectos reales, la altura del piso indica qué proporción de pruebas son nulas. Storey estima esa proporción, $\pi_0$, con los valores p mayores que un corte $\lambda$, donde casi no hay efectos reales, y multiplica los ajustes de BH por ella. Con muchos efectos reales, los valores q son más pequeños y se descubre más con la misma FDR.

## Definición

:::definicion[Estimación de la proporción de nulas]
Para un corte $\lambda \in (0, 1)$,
$$
\hat{\pi}_0(\lambda) = \min\Big(1,\ \frac{\#\{i : p_i > \lambda\}}{m\,(1 - \lambda)}\Big).
$$
Se basa en que los valores p de las nulas verdaderas son uniformes y los de los efectos reales casi nunca superan $\lambda$.
:::

:::definicion[Valor q de Storey]
Con los valores p ordenados,
$$
q_{(i)} = \hat{\pi}_0\,\min_{j \ge i}\frac{m\,p_{(j)}}{j}.
$$
Se declaran descubrimientos las pruebas con $q \le \alpha$; la FDR resultante es aproximadamente $\alpha$.
:::

:::nota[Qué significa cada símbolo]
- $\pi_0$: proporción de nulas verdaderas; $\hat{\pi}_0$: su estimación; $\lambda$: corte, usualmente 0.5.
- $\#\{i : p_i > \lambda\}$: número de valores p mayores que $\lambda$; $m$: número de pruebas.
- $p_{(i)}$: $i$-ésimo valor p más pequeño; $q_{(i)}$: su valor q; $j$: rangos desde $i$; $\alpha$: FDR aceptada.
:::

## Cómo usar la visualización

Mil valores p, 20 % de ellos con efecto real, se agregan en tandas de 50 al histograma (azul: nulas verdaderas; verde: efectos reales). La línea anaranjada es el piso estimado, $\hat{\pi}_0\,m/20$, y la línea punteada marca $\lambda$. Las lecturas comparan los descubrimientos con valores q y con Benjamini-Hochberg al mismo umbral.

Experimentos sugeridos:

1. Reproducir: $\hat{\pi}_0$ se acerca a 0.80 y los valores q dan algunos descubrimientos más que BH.
2. Bajar la proporción de nulas a 0.5: $\hat{\pi}_0$ baja a cerca de 0.5 y la ventaja de los valores q crece.
3. Bajar $\lambda$ a 0.1: entran al conteo valores p de efectos reales y $\hat{\pi}_0$ se sesga hacia arriba.

## Ejemplo

Doce marcadores de un análisis de sangre. Valores p ordenados: 0.0002, 0.001, 0.003, 0.006, 0.02, 0.04, 0.31, 0.52, 0.66, 0.78, 0.85 y 0.93.

1. Con $\lambda = 0.5$ hay 5 valores p mayores que 0.5: $\hat{\pi}_0 = 5/(12 \times 0.5) = 0.833$.
2. Ajustes de BH: 0.0024, 0.006, 0.012, 0.018, 0.048, 0.080, 0.531, ...
3. Valores q: $0.833 \times$ BH = 0.002, 0.005, 0.010, 0.015, 0.040, 0.067, 0.443, ...
4. Al 5 % ambos declaran 5 marcadores; con un umbral de 0.07, los valores q declaran 6 y BH sigue en 5.

:::figura[La mitad de las pruebas con efecto real: el piso del histograma es más bajo, π₀ estimada ronda 0.5 y los valores q dan claramente más descubrimientos que BH.]{componente="MultipleTestingGrid"}
```yaml
modo: qvalores
pruebas: 1000
nulas: 0.5
efecto: 3
```
:::

## Propiedades

- **Nunca más conservador que BH:** como $\hat{\pi}_0 \le 1$, cada valor q es a lo más el ajuste de BH.
- **Monótono** en los valores p, por el mínimo acumulado.
- **Depende de $\lambda$:** un corte bajo incluye efectos reales en el conteo; uno alto usa pocos datos y $\hat{\pi}_0$ es más variable.
- **Requiere muchas pruebas:** con pocas, la estimación del piso es muy imprecisa.

:::figura[Sin efectos reales el histograma es plano, π₀ estimada queda cerca de 1 y los valores q coinciden con los ajustes de BH.]{componente="MultipleTestingGrid"}
```yaml
modo: qvalores
pruebas: 1000
nulas: 1
efecto: 3
```
:::

## Errores comunes

- **Leer un valor q como probabilidad de que esa prueba sea nula.** Es la FDR de la lista que llega hasta ella; la probabilidad individual es la FDR local.
- **Calcularlo con pocas pruebas.** Con una decena, $\hat{\pi}_0$ cambia mucho de una muestra a otra.
- **Usar un $\lambda$ demasiado bajo.** El conteo incluye efectos reales y sobreestima $\pi_0$.

:::figura[Corte λ en 0.1 con efectos débiles: muchos valores p de efectos reales superan el corte y π₀ estimada queda por encima de la verdadera.]{componente="MultipleTestingGrid"}
```yaml
modo: qvalores
pruebas: 1000
nulas: 0.6
efecto: 1.5
lambda: 0.1
```
:::

## Conexiones

Afinan el [[procedimiento-de-benjamini-hochberg]] estimando la proporción de nulas, y se interpretan en la escala de la [[tasa-de-falsos-descubrimientos]], como el [[valor-p]] se interpreta en la del error tipo I.

## Formulario

:::formula[Proporción de nulas de Storey]
$$
\hat{\pi}_0(\lambda) = \min\Big(1,\ \frac{\#\{i : p_i > \lambda\}}{m\,(1 - \lambda)}\Big)
$$

- $\hat{\pi}_0$: proporción estimada de nulas verdaderas; $\lambda$: corte; $\#\{i : p_i > \lambda\}$: cuántos valores p superan el corte; $m$: número de pruebas.
:::

:::formula[Valor q]
$$
q_{(i)} = \hat{\pi}_0\,\min_{j \ge i}\frac{m\,p_{(j)}}{j}
$$

- $q_{(i)}$: valor q del rango $i$; $\hat{\pi}_0$: proporción estimada de nulas; $m$: número de pruebas; $p_{(j)}$: valores p ordenados; $j$: rangos desde $i$.
:::
