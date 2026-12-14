---
id: seleccion-del-mejor-subconjunto
titulo: Selección del mejor subconjunto
titulo_en: Best subset selection
alias:
  - búsqueda exhaustiva de modelos
  - todos los subconjuntos
  - best subset
modulo: 8
submodulo: '8.2'
orden: 34
nivel: intermedio
prerrequisitos:
  - r-cuadrada-ajustada
relaciones:
  - tipo: contrasta
    id: seleccion-de-variables-hacia-adelante-hacia-atras-y-por-pasos
etiquetas:
  - selección de modelos
  - búsqueda exhaustiva
  - especificación del modelo
  - predictores
resumen: >
  Ajusta los 2ᴾ modelos posibles con P predictores candidatos, toma el de menor suma de cuadrados residual de
  cada tamaño y elige entre esos con un criterio que penaliza la complejidad, como BIC, AIC o Cp.
formula: '\mathcal{M}_k = \arg\min_{|\mathcal{M}| = k} \text{SCR}(\mathcal{M}), \quad k = 0, \dots, P'
visualizacion:
  componente: RegressionPlayground
  parametros:
    modo: mejor-subconjunto
    valores:
      criterio: 1
      n: 60
      efecto: 0.6
      rho: 0.7
referencias:
  - clave: james-isl
    capitulo: '6.1'
  - clave: hastie-esl
publicado: true
---

## Intuición

Un hospital quiere predecir la duración de la estancia de sus pacientes con seis variables de ingreso: edad, número de diagnósticos, tipo de cirugía, índice de masa corporal, presión y hemoglobina. Con seis candidatos hay $2^6 = 64$ modelos posibles, y una computadora puede ajustarlos todos en un instante.

La **selección del mejor subconjunto** hace exactamente eso, en dos etapas. Primero, entre todos los modelos con el mismo número de predictores, se queda con el que ajusta mejor: ahí la comparación es justa, porque todos tienen la misma complejidad. Así obtiene un campeón por tamaño: el mejor con una variable, el mejor con dos, y así hasta seis. Después elige entre los campeones, y ahí ya no basta el ajuste, porque el modelo más grande siempre ajusta mejor a los datos con que se estimó. Hace falta un criterio que cobre por cada predictor, como el BIC, el AIC, el $C_p$ o la $R^2$ ajustada, o bien la validación cruzada.

## Definición

Sean $x_1, \dots, x_P$ los predictores candidatos y $n$ el número de observaciones.

1. Para cada $k = 0, 1, \dots, P$, entre los $\binom{P}{k}$ modelos con exactamente $k$ predictores (y un intercepto), se elige
$$\mathcal{M}_k = \arg\min_{|\mathcal{M}| = k} \text{SCR}(\mathcal{M}),$$
donde $\text{SCR}(\mathcal{M}) = \sum_i (y_i - \hat y_i)^2$ es la suma de cuadrados residual del modelo $\mathcal{M}$ ajustado por mínimos cuadrados, con $y_i$ la respuesta y $\hat y_i$ el valor ajustado.
2. Entre $\mathcal{M}_0, \dots, \mathcal{M}_P$ se elige el que minimiza un criterio penalizado, como $\text{BIC}$, $\text{AIC}$ o $C_p$, o el que maximiza la $R^2$ ajustada, o el de menor error de validación cruzada.

En total se ajustan $\sum_k \binom{P}{k} = 2^P$ modelos. Dentro de un mismo tamaño todos los criterios coinciden con la SCR, porque la penalización es la misma; solo difieren al comparar tamaños distintos.

## Cómo usar la visualización

El panel izquierdo muestra la suma de cuadrados residual de los 64 modelos según su número de predictores; la línea une el mejor de cada tamaño. El panel derecho es una cuadrícula: cada fila es el mejor modelo de un tamaño y cada casilla llena, un predictor incluido, con un color para los reales ($x_1, x_2, x_3$) y otro para los de ruido. El borde grueso marca el modelo que elige el criterio. La reproducción revela los campeones de menor a mayor tamaño.

Observa que la línea siempre baja: más predictores nunca aumentan la SCR. Cambia el criterio y observa cuál fila se elige. Reduce la escala de los efectos y observa que el criterio prefiere modelos más chicos.

## Ejemplo

Con $n = 30$ pacientes, tres candidatos y suma de cuadrados total 500, las SCR de los ocho modelos son: ninguno 500; $x_1$ 300, $x_2$ 350, $x_3$ 420; $\{x_1, x_2\}$ 240, $\{x_1, x_3\}$ 280, $\{x_2, x_3\}$ 330; los tres 236.

1. Campeones: $\mathcal{M}_1 = \{x_1\}$, $\mathcal{M}_2 = \{x_1, x_2\}$, $\mathcal{M}_3 = \{x_1, x_2, x_3\}$.
2. $R^2$ ajustada $= 1 - \frac{\text{SCR}/(n - k - 1)}{500/29}$, con $500/29 = 17.24$.
3. $\mathcal{M}_1$: $1 - (300/28)/17.24 = 0.379$.
4. $\mathcal{M}_2$: $1 - (240/27)/17.24 = 0.484$; $\mathcal{M}_3$: $1 - (236/26)/17.24 = 0.474$.
5. Se elige $\{x_1, x_2\}$: agregar $x_3$ reduce la SCR en solo 4 unidades, menos de lo que cuesta el grado de libertad.

:::figura[Con AIC: la penalización 2 por coeficiente es más leve que la de BIC y el modelo elegido es x₁, x₂ y x₃, el verdadero.]{componente="RegressionPlayground"}
```yaml
modo: mejor-subconjunto
valores:
  criterio: 0
  n: 60
  efecto: 0.6
  rho: 0.7
```
:::

## Propiedades

- **Óptimo en su clase:** para cada tamaño encuentra el modelo de menor SCR, cosa que la búsqueda por pasos no garantiza.
- **Costo exponencial:** $2^P$ ajustes; con algoritmos de ramificación y acotamiento es práctico hasta unos 40 candidatos, y con optimización entera mixta, más.
- **Anidamiento no garantizado:** el mejor modelo de tamaño $k + 1$ no tiene por qué contener al de tamaño $k$.
- **Varianza alta:** al explorar tantos modelos, el elegido se adapta al ruido de la muestra; con muchos candidatos y pocos datos puede sobreajustar.

:::figura[Con R² ajustada: su penalización es la más leve y el modelo elegido es x₁, x₂, x₃ y x₄, uno con un predictor de ruido.]{componente="RegressionPlayground"}
```yaml
modo: mejor-subconjunto
valores:
  criterio: 3
  n: 60
  efecto: 0.6
  rho: 0.7
```
:::

## Errores comunes

- **Elegir el modelo de menor SCR global.** Siempre es el modelo completo; la SCR solo sirve para comparar modelos del mismo tamaño.
- **Usar $R^2$ sin ajustar entre tamaños.** Igual que la SCR, siempre favorece al más grande.
- **Creer que el modelo elegido es el verdadero.** Es el mejor según un criterio y una muestra; con efectos débiles puede omitir predictores reales.

:::figura[Efectos débiles: con la escala de los efectos en 0.25, el modelo elegido por BIC es el que solo tiene intercepto: omite los tres predictores reales porque su aporte no supera la penalización.]{componente="RegressionPlayground"}
```yaml
modo: mejor-subconjunto
valores:
  criterio: 1
  n: 60
  efecto: 0.25
  rho: 0.7
```
:::

## Conexiones

La selección del mejor subconjunto es la versión exhaustiva de la [[seleccion-de-variables-hacia-adelante-hacia-atras-y-por-pasos]]. Su segunda etapa necesita un criterio: la [[r-cuadrada-ajustada]], el [[criterio-de-informacion-de-akaike-aic]], el [[criterio-de-informacion-bayesiano-bic]], el [[cp-de-mallows]] o la [[validacion-cruzada-k-fold]]. Su tendencia a sobreajustar con muchos candidatos ilustra el [[dilema-sesgo-varianza]].

## Formulario

:::formula[Mejor modelo de cada tamaño]
$$
\mathcal{M}_k = \arg\min_{|\mathcal{M}| = k} \text{SCR}(\mathcal{M})
$$

- $\mathcal{M}$: conjunto de predictores de un modelo.
- $k$: número de predictores, sin contar el intercepto.
- $\text{SCR}$: suma de cuadrados residual.
:::

:::formula[Suma de cuadrados residual]
$$
\text{SCR}(\mathcal{M}) = \sum_{i=1}^{n} (y_i - \hat y_i)^2
$$

- $y_i$: respuesta de la observación $i$.
- $\hat y_i$: valor ajustado por el modelo $\mathcal{M}$.
- $n$: número de observaciones.
:::

:::formula[Número de modelos]
$$
\sum_{k=0}^{P} \binom{P}{k} = 2^P
$$

- $P$: número de predictores candidatos.
- $\binom{P}{k}$: número de modelos con $k$ predictores.
:::

:::formula[R cuadrada ajustada]
$$
R^2_{\text{aj}} = 1 - \frac{\text{SCR}/(n - k - 1)}{\text{SCT}/(n - 1)}
$$

- $\text{SCT}$: suma de cuadrados total.
- $k$: número de predictores.
:::
