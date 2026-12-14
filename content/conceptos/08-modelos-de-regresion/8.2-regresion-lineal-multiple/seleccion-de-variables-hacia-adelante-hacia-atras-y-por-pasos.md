---
id: seleccion-de-variables-hacia-adelante-hacia-atras-y-por-pasos
titulo: Selección de variables hacia adelante, hacia atrás y por pasos
titulo_en: Forward, backward and stepwise selection
alias:
  - selección por pasos
  - stepwise
  - eliminación hacia atrás
  - selección hacia adelante
modulo: 8
submodulo: '8.2'
orden: 33
nivel: intermedio
prerrequisitos:
  - r-cuadrada-ajustada
  - pruebas-f-parciales
relaciones:
  - tipo: contrasta
    id: seleccion-del-mejor-subconjunto
etiquetas:
  - selección de modelos
  - búsqueda codiciosa
  - especificación del modelo
  - predictores
resumen: >
  Construye un modelo agregando o quitando un predictor a la vez según el que más mejora un criterio,
  como AIC o BIC, y se detiene cuando ningún cambio mejora; es rápido, pero no garantiza el mejor modelo.
formula: 'j^* = \arg\min_{j} \operatorname{AIC}(\mathcal{M} \pm x_j)'
visualizacion:
  componente: RegressionPlayground
  parametros:
    modo: seleccion-por-pasos
    valores:
      direccion: 0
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

Una cadena de tiendas quiere predecir las ventas mensuales de cada sucursal y tiene seis candidatos: superficie, estacionamiento, tráfico peatonal, competidores cercanos, antigüedad y número de cajas. Probar todas las combinaciones es fácil con seis, pero con cuarenta candidatos habría más de un billón de modelos.

La **selección por pasos** toma decisiones locales. Hacia adelante, parte del modelo sin predictores y en cada paso agrega el que más mejora el criterio, como quien arma un equipo eligiendo primero al mejor jugador, luego al que mejor complementa al primero, y así. Hacia atrás, parte del modelo completo y quita en cada paso el que menos aporta. La versión por pasos combina ambas: en cada paso puede agregar o quitar. Todas se detienen cuando ningún movimiento mejora el criterio.

El precio de la rapidez es que una decisión temprana condiciona el resto: si el primer predictor elegido era un sustituto ruidoso de otro mejor, la búsqueda puede no corregirlo nunca.

## Definición

Sean $x_1, \dots, x_P$ los predictores candidatos, $\mathcal{M}$ un conjunto de ellos (el modelo actual, siempre con intercepto) y $C(\mathcal{M})$ un criterio a minimizar, como AIC, BIC o $C_p$.

- **Hacia adelante:** se parte de $\mathcal{M}_0 = \varnothing$. En cada paso se calcula $C(\mathcal{M} \cup \{x_j\})$ para cada $x_j \notin \mathcal{M}$ y se agrega $j^* = \arg\min_j C(\mathcal{M} \cup \{x_j\})$ si mejora $C(\mathcal{M})$.
- **Hacia atrás:** se parte de $\mathcal{M}_0 = \{x_1, \dots, x_P\}$ y en cada paso se quita el predictor cuya eliminación más reduce $C$. Requiere $n > P + 1$, con $n$ el número de observaciones.
- **Por pasos:** en cada paso se considera agregar cualquier predictor ausente o quitar cualquiera presente, y se toma el movimiento que más reduce $C$.

La búsqueda termina cuando ningún movimiento disponible reduce $C$. Hacia adelante evalúa a lo más $1 + P(P + 1)/2$ modelos, frente a los $2^P$ de la búsqueda exhaustiva. Las versiones clásicas usan valores $p$ de pruebas $F$ parciales en lugar de un criterio.

## Cómo usar la visualización

El panel izquierdo muestra los 64 modelos posibles con seis candidatos, según su número de predictores y su criterio; el camino de la búsqueda va resaltado y el anillo marca el mejor de los 64. El panel derecho muestra, para el modelo del paso actual, el criterio que resultaría de cada movimiento posible: las barras que bajan de la línea punteada mejoran el criterio. Los predictores $x_1$, $x_2$ y $x_3$ tienen efecto real, y $x_4$ es ruido correlacionado con $x_1$. La reproducción avanza un paso de la búsqueda a la vez.

Recorre los pasos y observa que siempre se toma la barra más baja. Cambia la dirección y compara dónde termina cada búsqueda con el anillo del mejor modelo. Sube la correlación de $x_4$ con $x_1$ y observa cuándo la búsqueda se confunde.

## Ejemplo

Con $n = 50$ sucursales y tres candidatos, el AIC (salvo una constante) es $n\log(\text{SCR}/n) + 2k$, donde SCR es la suma de cuadrados residual y $k$ el número de coeficientes.

1. Modelo nulo: SCR = 200, $\text{AIC} = 50\log 4 + 2 = 71.31$.
2. Paso 1, candidatos: con $x_1$ SCR = 120, AIC = $50\log 2.4 + 4 = 47.77$; con $x_2$ SCR = 150, AIC = 58.93; con $x_3$ SCR = 190, AIC = 70.75. Se agrega $x_1$.
3. Paso 2: con $x_1, x_2$ SCR = 100, AIC = $50\log 2 + 6 = 40.66$; con $x_1, x_3$ SCR = 118, AIC = 48.93. Se agrega $x_2$.
4. Paso 3: con los tres, SCR = 99, AIC = $50\log 1.98 + 8 = 42.16 > 40.66$. Agregar $x_3$ empeora el criterio.
5. La búsqueda se detiene en $\{x_1, x_2\}$ tras evaluar 7 de los 8 modelos posibles.

:::figura[Hacia atrás: partiendo de los seis predictores y quitando uno a la vez con BIC, la búsqueda termina en x₁, x₂ y x₄, que con estos datos también es el mejor de los 64 por BIC: el ruido correlacionado con x₁ desplaza a x₃, cuyo efecto es el más débil.]{componente="RegressionPlayground"}
```yaml
modo: seleccion-por-pasos
valores:
  direccion: 1
  criterio: 1
  n: 60
  efecto: 0.6
  rho: 0.7
```
:::

## Propiedades

- **Codicia:** cada paso es óptimo localmente, pero la secuencia no garantiza el óptimo global; los modelos de hacia adelante están anidados.
- **Costo:** del orden de $P^2$ ajustes, frente a $2^P$; permite cientos de candidatos.
- **Hacia adelante con $P > n$:** puede usarse aunque haya más predictores que observaciones, a diferencia de hacia atrás.
- **Inferencia posterior inválida:** los valores $p$ y los intervalos del modelo final no toman en cuenta la selección y son demasiado optimistas.
- **Inestabilidad:** cambios pequeños en los datos pueden cambiar el modelo elegido.

:::figura[Por pasos: agregando o quitando en cada paso con BIC, la búsqueda termina en x₁ y x₂ después de 2 pasos.]{componente="RegressionPlayground"}
```yaml
modo: seleccion-por-pasos
valores:
  direccion: 2
  criterio: 1
  n: 60
  efecto: 0.6
  rho: 0.7
```
:::

## Errores comunes

- **Creer que el resultado es el mejor modelo posible.** Es el final de un camino codicioso; la búsqueda exhaustiva puede encontrar uno mejor.
- **Reportar los valores $p$ del modelo final como si no hubiera habido selección.** Están sesgados hacia la significancia.
- **Interpretar la exclusión de un predictor como prueba de que no tiene efecto.** Puede haber sido desplazado por otro correlacionado.
- **Esperar que hacia adelante y hacia atrás coincidan.** Con predictores correlacionados suelen terminar en modelos distintos.

:::figura[Una decisión temprana equivocada: con 40 observaciones y x₄ muy correlacionado con x₁, hacia adelante con AIC termina en x₂, x₃ y x₄, mientras que el mejor de los 64 modelos es x₁, x₂ y x₃, el verdadero.]{componente="RegressionPlayground"}
```yaml
modo: seleccion-por-pasos
semilla: 21
valores:
  direccion: 0
  criterio: 0
  n: 40
  efecto: 0.6
  rho: 0.85
```
:::

## Conexiones

La selección por pasos es la alternativa barata a la [[seleccion-del-mejor-subconjunto]]. Puede guiarse por [[pruebas-f-parciales]], por la [[r-cuadrada-ajustada]], por el [[criterio-de-informacion-de-akaike-aic]], el [[criterio-de-informacion-bayesiano-bic]] o el [[cp-de-mallows]]. Su objetivo es evitar el [[sobreajuste-y-subajuste|sobreajuste]], y la [[multicolinealidad]] es la causa usual de su inestabilidad.

## Formulario

:::formula[Paso hacia adelante]
$$
j^* = \arg\min_{x_j \notin \mathcal{M}} C(\mathcal{M} \cup \{x_j\})
$$

- $\mathcal{M}$: conjunto de predictores del modelo actual.
- $x_j$: predictor candidato.
- $C$: criterio a minimizar.
:::

:::formula[Paso hacia atrás]
$$
j^* = \arg\min_{x_j \in \mathcal{M}} C(\mathcal{M} \setminus \{x_j\})
$$

- $\mathcal{M} \setminus \{x_j\}$: modelo actual sin el predictor $x_j$.
:::

:::formula[Regla de parada]
$$
\min_{\mathcal{M}'} C(\mathcal{M}') \ge C(\mathcal{M}) \Rightarrow \text{detenerse}
$$

- $\mathcal{M}'$: modelos alcanzables con un movimiento desde $\mathcal{M}$.
:::

:::formula[AIC de un modelo lineal]
$$
\operatorname{AIC} = n\log\frac{\text{SCR}}{n} + 2k + \text{constante}
$$

- $n$: número de observaciones.
- $\text{SCR}$: suma de cuadrados residual.
- $k$: número de coeficientes, el intercepto incluido.
:::

:::formula[Modelos evaluados hacia adelante]
$$
1 + \frac{P(P + 1)}{2} \quad \text{frente a} \quad 2^P
$$

- $P$: número de predictores candidatos.
:::
