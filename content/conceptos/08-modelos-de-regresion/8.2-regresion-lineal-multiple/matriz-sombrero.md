---
id: matriz-sombrero
titulo: Matriz sombrero
titulo_en: Hat matrix
alias:
  - matriz de proyección
  - matriz H
  - apalancamiento
modulo: 8
submodulo: '8.2'
orden: 4
nivel: intermedio
prerrequisitos:
  - interpretacion-geometrica-como-proyeccion
  - traza-de-una-matriz
relaciones:
  - tipo: relacionado
    id: residuos
etiquetas:
  - matriz de proyección
  - apalancamiento
  - valores ajustados
  - traza
  - regresión múltiple
resumen: >
  Matriz H = X(XᵀX)⁻¹Xᵀ que convierte las respuestas en valores ajustados, ŷ = Hy. Su diagonal mide el
  apalancamiento: cuánto influye cada observación en su propio ajuste.
formula: '\mathbf{H} = \mathbf{X}(\mathbf{X}^\top\mathbf{X})^{-1}\mathbf{X}^\top, \qquad \hat{\mathbf{y}} = \mathbf{H}\mathbf{y}, \qquad h_{ii} \in [1/n,\ 1]'
visualizacion:
  componente: RegressionPlayground
  parametros:
    modo: sombrero
    nombres:
      x: dosis del medicamento (mg)
      y: reducción de la presión (mmHg)
    puntos: [[1, 2], [2, 3], [3, 5], [4, 4], [5, 6]]
    valores:
      posicion: 5
    casos:
      - nombre: 'Dosis del ensayo'
        descripcion: 'Con dosis de 1 a 5 mg, los extremos tienen apalancamiento 0.6 y la dosis central, 0.2.'
        valores: {posicion: 5}
      - nombre: 'Una dosis muy alta'
        descripcion: 'Si el último paciente recibe 12 mg, su apalancamiento sube a 0.95: casi decide solo dónde pasa la recta.'
        valores: {posicion: 12}
      - nombre: 'Dosis en medio'
        descripcion: 'Si recibe 2.5 mg, cerca de la media de los demás, su apalancamiento baja a 0.2.'
        valores: {posicion: 2.5}
referencias:
  - clave: hastie-esl
    capitulo: '3.2'
  - clave: james-isl
    capitulo: '3.3'
publicado: true
---

## Intuición

Los valores ajustados de una regresión son combinaciones lineales de las respuestas observadas: cada $\hat{y}_i$ es un promedio ponderado de todas las $y_j$. La **matriz sombrero** guarda esos pesos. Se llama así porque le pone el gorro a $\mathbf{y}$: $\hat{\mathbf{y}} = \mathbf{H}\mathbf{y}$.

El elemento de la diagonal $h_{ii}$, el **apalancamiento**, es el peso que tiene la propia $y_i$ en su valor ajustado. Un paciente con una dosis típica comparte el ajuste con muchos vecinos parecidos y su apalancamiento es pequeño. Un paciente con una dosis muy distinta a los demás no tiene vecinos: la recta casi tiene que pasar por él, y su apalancamiento se acerca a 1. Es como una palanca: un punto lejos del centro mueve mucho el extremo de la recta.

El apalancamiento solo depende de los valores de $x$, no de las respuestas. Por eso dice qué observaciones podrían influir mucho, antes de ver si de hecho lo hacen.

## Definición

:::definicion[Matriz sombrero]
Para una matriz de diseño $\mathbf{X}$ de $n \times p$ con rango $p$,
$$
\mathbf{H} = \mathbf{X}(\mathbf{X}^\top\mathbf{X})^{-1}\mathbf{X}^\top, \qquad \hat{\mathbf{y}} = \mathbf{H}\mathbf{y}, \qquad \mathbf{e} = (\mathbf{I} - \mathbf{H})\mathbf{y}.
$$
El apalancamiento de la observación $i$ es $h_{ii}$, el elemento $i$ de la diagonal. En la regresión simple,
$$
h_{ii} = \frac{1}{n} + \frac{(x_i - \bar{x})^2}{S_{xx}}.
$$
:::

donde $\mathbf{X}^\top$ es la transpuesta, $(\cdot)^{-1}$ la inversa, $\mathbf{y}$ el vector de respuestas, $\hat{\mathbf{y}}$ el de ajustados, $\mathbf{e}$ el de residuos, $\mathbf{I}$ la identidad de $n \times n$, $n$ el número de observaciones, $\bar{x}$ la media de $x$ y $S_{xx} = \sum (x_i - \bar{x})^2$.

## Cómo usar la visualización

Cada paciente es un círculo cuyo tamaño crece con su apalancamiento, escrito encima. El control mueve la dosis del último paciente, en naranja; la recta se reajusta. Tras el botón de reinicio, la reproducción lleva a ese paciente desde la dosis media de los demás hasta la elegida. Abajo, la matriz sombrero se colorea por el tamaño de sus entradas y su diagonal se resalta. El panel da el apalancamiento del último paciente, su promedio $p/n$ y la traza.

Reinicia y reproduce para ver crecer el apalancamiento. Carga la dosis muy alta y compara la pendiente. Comprueba que la traza siempre vale 2.

## Ejemplo

Cinco pacientes con dosis de 1 a 5 mg.

1. $\bar{x} = 3$ y $S_{xx} = 4 + 1 + 0 + 1 + 4 = 10$.
2. Apalancamientos: $h_{11} = 1/5 + 4/10 = 0.6$, $h_{22} = 0.2 + 0.1 = 0.3$, $h_{33} = 0.2$, $h_{44} = 0.3$ y $h_{55} = 0.6$.
3. Suman $0.6 + 0.3 + 0.2 + 0.3 + 0.6 = 2 = p$, la traza de $\mathbf{H}$.
4. Fila 1 de $\mathbf{H}$: $h_{1j} = 1/5 + (x_1 - 3)(x_j - 3)/10$, es decir $(0.6,\ 0.4,\ 0.2,\ 0,\ -0.2)$; el ajuste del primer paciente pesa su propia respuesta con 0.6.
5. Si el último paciente recibiera 12 mg, su apalancamiento sería 0.95 y la pendiente pasaría de 0.9 a cerca de 0.3.

:::figura[Ensayo del ejemplo: los apalancamientos son 0.6, 0.3, 0.2, 0.3 y 0.6, y la diagonal de H suma 2.]{componente="RegressionPlayground"}
```yaml
modo: sombrero
nombres:
  x: dosis del medicamento (mg)
  y: reducción de la presión (mmHg)
puntos: [[1, 2], [2, 3], [3, 5], [4, 4], [5, 6]]
valores:
  posicion: 5
```
:::

## Propiedades

- **Simétrica e idempotente:** $\mathbf{H}^\top = \mathbf{H}$ y $\mathbf{H}\mathbf{H} = \mathbf{H}$, como toda proyección ortogonal.
- **Traza:** $\operatorname{tr}(\mathbf{H}) = \sum_i h_{ii} = p$; el apalancamiento promedio es $p/n$.
- **Rango:** con ordenada al origen, $1/n \le h_{ii} \le 1$.
- **Varianzas:** $\operatorname{Var}(\hat{y}_i) = \sigma^2 h_{ii}$ y $\operatorname{Var}(e_i) = \sigma^2(1 - h_{ii})$: los puntos con apalancamiento alto tienen residuos chicos.
- **Regla práctica:** un apalancamiento mayor que $2p/n$ o $3p/n$ merece revisión.

:::figura[Una dosis muy alta: con 12 mg el último paciente tiene apalancamiento 0.95 y la pendiente baja a cerca de 0.3; su círculo domina la gráfica.]{componente="RegressionPlayground"}
```yaml
modo: sombrero
nombres:
  x: dosis del medicamento (mg)
  y: reducción de la presión (mmHg)
puntos: [[1, 2], [2, 3], [3, 5], [4, 4], [5, 6]]
valores:
  posicion: 12
```
:::

## Errores comunes

- **Confundir apalancamiento con influencia.** Un punto con apalancamiento alto que sigue la tendencia no cambia nada; influye cuando además se aparta de ella.
- **Buscar atípicos solo en y.** El apalancamiento mira los valores de $x$ y detecta casos raros que el residuo puede esconder.
- **Calcular la matriz completa con muchos datos.** Tiene $n \times n$ entradas; para la diagonal basta $h_{ii} = \mathbf{x}_i^\top(\mathbf{X}^\top\mathbf{X})^{-1}\mathbf{x}_i$.
- **Esperar apalancamiento cero en el centro.** El mínimo es $1/n$, no cero.

:::figura[En el centro de los demás: con 2.5 mg, la media de las otras cuatro dosis, el último paciente tiene el apalancamiento mínimo, 1/5 = 0.2.]{componente="RegressionPlayground"}
```yaml
modo: sombrero
nombres:
  x: dosis del medicamento (mg)
  y: reducción de la presión (mmHg)
puntos: [[1, 2], [2, 3], [3, 5], [4, 4], [5, 6]]
valores:
  posicion: 2.5
```
:::

## Conexiones

Es la matriz de la [[interpretacion-geometrica-como-proyeccion]]; su [[traza-de-una-matriz|traza]] cuenta los coeficientes. Determina la varianza de los [[residuos]] y la base de las medidas de influencia.

## Formulario

:::formula[Matriz sombrero]
$$
\mathbf{H} = \mathbf{X}(\mathbf{X}^\top\mathbf{X})^{-1}\mathbf{X}^\top
$$

- $\mathbf{X}$: matriz de diseño de $n \times p$; $\mathbf{X}^\top$: transpuesta; $(\cdot)^{-1}$: inversa.
:::

:::formula[Valores ajustados y residuos]
$$
\hat{\mathbf{y}} = \mathbf{H}\mathbf{y}, \qquad \mathbf{e} = (\mathbf{I} - \mathbf{H})\mathbf{y}
$$

- $\mathbf{I}$: identidad de $n \times n$.
:::

:::formula[Apalancamiento en la regresión simple]
$$
h_{ii} = \frac{1}{n} + \frac{(x_i - \bar{x})^2}{S_{xx}}
$$

- $h_{ii}$: elemento $i$ de la diagonal; $\bar{x}$: media de $x$; $S_{xx}$: suma de cuadrados de $x$.
:::

:::formula[Traza y promedio]
$$
\sum_{i=1}^{n} h_{ii} = p, \qquad \bar{h} = \frac{p}{n}
$$

- $p$: número de coeficientes; $\bar{h}$: apalancamiento promedio.
:::
