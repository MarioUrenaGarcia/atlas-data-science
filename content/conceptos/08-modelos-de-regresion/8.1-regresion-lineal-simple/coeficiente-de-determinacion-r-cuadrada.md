---
id: coeficiente-de-determinacion-r-cuadrada
titulo: Coeficiente de determinación R cuadrada
titulo_en: Coefficient of determination R squared
alias:
  - R cuadrada
  - R²
  - coeficiente de determinación
modulo: 8
submodulo: '8.1'
orden: 5
nivel: basico
prerrequisitos:
  - suma-de-cuadrados-total-explicada-y-residual
relaciones:
  - tipo: relacionado
    id: residuos
etiquetas:
  - bondad de ajuste
  - variación explicada
  - correlación
  - regresión lineal
  - R cuadrada
resumen: >
  Fracción de la variación total de la respuesta que explica la recta de regresión. Vale entre 0 y 1 y,
  en la regresión simple, es el cuadrado de la correlación entre x y y.
formula: 'R^2 = \frac{\text{SSR}}{\text{SST}} = 1 - \frac{\text{SSE}}{\text{SST}} = r^2'
visualizacion:
  componente: RegressionPlayground
  parametros:
    modo: r2
    nombres:
      x: horas de entrenamiento por semana
      y: tiempo en 5 km (min)
    valores:
      ordenada: 35
      pendiente: -1.2
      ruido: 2
      n: 25
    casos:
      - nombre: 'Corredores típicos'
        descripcion: 'Con desviación de 2 minutos alrededor de la recta, la R cuadrada ronda 0.66.'
        valores: {ordenada: 35, pendiente: -1.2, ruido: 2, n: 25}
      - nombre: 'Sin ruido'
        descripcion: 'Si cada tiempo dependiera solo del entrenamiento, los puntos caerían sobre la recta y la R cuadrada valdría 1.'
        valores: {ordenada: 35, pendiente: -1.2, ruido: 0, n: 25}
      - nombre: 'Más corredores'
        descripcion: 'Con 60 corredores y el mismo ruido, la R cuadrada no tiende a 1: ronda 0.73, porque mide la mezcla de tendencia y ruido, no la precisión de la recta.'
        valores: {ordenada: 35, pendiente: -1.2, ruido: 2, n: 60}
referencias:
  - clave: james-isl
    capitulo: '3.1'
  - clave: degroot
publicado: true
---

## Intuición

Un entrenador quiere saber cuánto de la diferencia entre los tiempos de sus corredores en 5 kilómetros se debe a las horas de entrenamiento. Los tiempos varían mucho: unos corren en 22 minutos y otros en 35. Una recta contra las horas de entrenamiento explica parte de esa variación; el resto se debe a la edad, la genética, el descanso o el azar del día.

La **R cuadrada** pone un número a esa parte. Si vale 0.6, la recta explica el 60 % de la variación de los tiempos alrededor de su promedio y el 40 % queda en los residuos. Si vale 1, todos los puntos están sobre la recta; si vale 0, la recta no mejora en nada a predecir con el promedio.

Es una medida relativa: compara el error de la recta con el error de no usar la variable explicativa. Por eso no tiene unidades y sirve para comparar el ajuste de modelos con la misma respuesta. Pero no dice si la recta es la forma correcta ni si la relación es causal.

## Definición

:::definicion[Coeficiente de determinación]
Para la recta de mínimos cuadrados con ordenada al origen,
$$
R^2 = \frac{\text{SSR}}{\text{SST}} = 1 - \frac{\text{SSE}}{\text{SST}}.
$$
En la regresión simple, $R^2 = r^2$, el cuadrado del coeficiente de correlación de Pearson entre $x$ y $y$.
:::

donde SST es la suma de cuadrados total, SSR la suma explicada, SSE la suma residual y $r$ la correlación muestral. Requiere $\text{SST} > 0$, es decir, que no todas las respuestas sean iguales.

## Cómo usar la visualización

Los puntos son corredores generados alrededor de la recta verdadera, punteada, con la desviación del ruido que fija el control; la recta naranja es la ajustada y la línea gris, la media de los tiempos. La barra de la derecha se llena con la fracción explicada. La reproducción, desde el botón de reinicio, sube el ruido de 0 al valor elegido: los mismos puntos se alejan de la recta y la R cuadrada baja desde 1.

Reinicia y reproduce para ver caer la R cuadrada. Sube el ruido y observa que la pendiente ajustada casi no cambia. Compara los casos con 25 y con 60 corredores.

## Ejemplo

Con las ventas de helado del ejemplo de las sumas de cuadrados, $\text{SST} = 5850$, $\text{SSR} = 5760$ y $\text{SSE} = 90$.

1. $R^2 = 5760/5850 \approx 0.985$: la temperatura explica el 98.5 % de la variación de las ventas.
2. Equivalente: $1 - 90/5850 = 1 - 0.0154 \approx 0.985$.
3. La correlación es $r = S_{xy}/\sqrt{S_{xx}S_{yy}} = 720/\sqrt{90 \cdot 5850} \approx 0.992$, y $r^2 \approx 0.985$.
4. En otro conjunto, con $\text{SST} = 400$ y $\text{SSE} = 300$, $R^2 = 0.25$: la recta solo explica una cuarta parte.
5. Una R cuadrada de 0.25 no implica una pendiente pequeña: indica que hay mucha variación alrededor de la recta.

:::figura[Una R cuadrada de un cuarto: con la misma pendiente verdadera de -1.2 minutos por hora y ruido de 6 minutos, la recta ajustada tiene pendiente -1.19 pero explica solo el 26 % de la variación.]{componente="RegressionPlayground"}
```yaml
modo: r2
semilla: 68
nombres:
  x: horas de entrenamiento por semana
  y: tiempo en 5 km (min)
valores:
  ordenada: 35
  pendiente: -1.2
  ruido: 6
  n: 25
```
:::

## Propiedades

- **Rango:** $0 \le R^2 \le 1$ para mínimos cuadrados con ordenada al origen.
- **Igual a $r^2$:** en la regresión simple, y también al cuadrado de la correlación entre $y$ y $\hat{y}$ en la regresión múltiple.
- **Depende del ruido:** con la misma recta verdadera, más ruido baja la R cuadrada sin cambiar la pendiente.

:::figura[Más ruido, misma tendencia: con desviación de 4 minutos, la pendiente ajustada sigue cerca de -1.2, pero la R cuadrada baja a cerca de 0.41.]{componente="RegressionPlayground"}
```yaml
modo: r2
semilla: 51
nombres:
  x: horas de entrenamiento por semana
  y: tiempo en 5 km (min)
valores:
  ordenada: 35
  pendiente: -1.2
  ruido: 4
  n: 25
```
:::
- **Depende del rango de x:** con los mismos errores, ampliar el rango de $x$ aumenta SSR y sube la R cuadrada.
- **Nunca baja al agregar variables:** en la regresión múltiple, cada variable nueva la sube o la deja igual, por eso existe la R cuadrada ajustada.

## Errores comunes

- **Leerla como medida de causalidad.** Una R cuadrada alta puede deberse a una variable común que mueve a las dos.
- **Creer que alta significa modelo correcto.** Datos con relación curva pueden dar R cuadrada alta con una recta; los residuos muestran el problema.

:::figura[Alta pero curva: los usuarios de una aplicación crecen cada vez más rápido; la recta tiene R cuadrada de 0.946, pero sus residuos son positivos en los extremos y negativos en medio.]{componente="RegressionPlayground"}
```yaml
modo: residuos
nombres:
  x: mes desde el lanzamiento
  y: usuarios (miles)
puntos: [[1, 10], [2, 12], [3, 15], [4, 19], [5, 24], [6, 30], [7, 38], [8, 48]]
```
:::
- **Comparar R cuadradas con respuestas distintas.** Si una regresión usa $y$ y otra $\log y$, sus R cuadradas no son comparables.
- **Despreciar una R cuadrada baja.** En datos humanos con mucha variabilidad, una pendiente bien estimada y útil puede venir con R cuadrada de 0.1.

## Conexiones

Es la razón entre las partes de la [[suma-de-cuadrados-total-explicada-y-residual]] y, en la regresión simple, el cuadrado del [[coeficiente-de-correlacion-de-pearson]]. Lo que no explica son los [[residuos]].

## Formulario

:::formula[Definición]
$$
R^2 = \frac{\text{SSR}}{\text{SST}} = 1 - \frac{\text{SSE}}{\text{SST}}
$$

- SSR: suma de cuadrados explicada; SSE: suma residual; SST: suma total.
:::

:::formula[Relación con la correlación]
$$
R^2 = r^2 = \frac{S_{xy}^2}{S_{xx} S_{yy}}
$$

- $r$: correlación de Pearson; $S_{xy}$: suma de productos cruzados; $S_{xx}$, $S_{yy}$: sumas de cuadrados de $x$ y de $y$ alrededor de sus medias.
:::
