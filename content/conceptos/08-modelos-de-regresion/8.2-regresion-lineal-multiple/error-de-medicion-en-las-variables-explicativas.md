---
id: error-de-medicion-en-las-variables-explicativas
titulo: Error de medición en las variables explicativas
titulo_en: Errors-in-variables
alias:
  - errores en las variables
  - sesgo de atenuación
  - dilución de la regresión
modulo: 8
submodulo: '8.2'
orden: 32
nivel: avanzado
prerrequisitos:
  - minimos-cuadrados-ordinarios
relaciones:
  - tipo: relacionado
    id: sesgo-por-variable-omitida
etiquetas:
  - sesgo
  - medición
  - atenuación
  - especificación del modelo
resumen: >
  Si un predictor se mide con error aleatorio, la pendiente de mínimos cuadrados se encoge hacia cero por la
  razón de confiabilidad λ; el error en la respuesta, en cambio, solo aumenta la varianza.
formula: '\operatorname{plim}\hat\beta_1 = \lambda\,\beta_1, \quad \lambda = \frac{\sigma_{x^*}^2}{\sigma_{x^*}^2 + \sigma_u^2}'
visualizacion:
  componente: RegressionPlayground
  parametros:
    modo: error-de-medicion
    valores:
      donde: 0
      error: 0.8
      n: 50
referencias:
  - clave: wasserman
  - clave: angrist-pischke
publicado: true
---

## Intuición

Un agrónomo quiere saber cuánto aumenta el rendimiento del maíz por cada kilogramo de nitrógeno aplicado, pero la dosis que registra es la que el productor dice haber aplicado, no la que realmente llegó al suelo. Unos productores sobreestiman, otros subestiman. En la gráfica, cada punto queda desplazado horizontalmente de su posición verdadera, al azar.

Ese desplazamiento horizontal estira la nube a lo ancho sin estirarla a lo alto, y una nube más ancha con la misma altura tiene una recta más plana. La pendiente estimada se **atenúa**: sale más chica en valor absoluto que la verdadera, aunque haya miles de datos. Ningún tamaño de muestra lo arregla, porque la regresión mide la relación entre el rendimiento y la dosis registrada, que de verdad es más débil que la relación con la dosis aplicada.

El error en la respuesta se comporta distinto: desplaza los puntos verticalmente, lo que agrega ruido pero no cambia la inclinación promedio.

## Definición

Suponga que $y = \beta_0 + \beta_1 x^* + \varepsilon$, donde $x^*$ es el valor verdadero del predictor, $\beta_0$ y $\beta_1$ los coeficientes y $\varepsilon$ el error del modelo. Se observa $x = x^* + u$, donde $u$ es un error de medición clásico: media cero, varianza $\sigma_u^2$ e independiente de $x^*$ y de $\varepsilon$. La pendiente de mínimos cuadrados de $y$ sobre $x$ cumple

$$\operatorname{plim}_{n\to\infty}\hat\beta_1 = \beta_1\,\frac{\operatorname{Var}(x^*)}{\operatorname{Var}(x^*) + \sigma_u^2} = \lambda\,\beta_1,$$

donde $\operatorname{plim}$ es el límite en probabilidad, $n$ el tamaño de muestra y $\lambda = \sigma_{x^*}^2/(\sigma_{x^*}^2 + \sigma_u^2) \in (0, 1]$ es la **razón de confiabilidad**, con $\sigma_{x^*}^2 = \operatorname{Var}(x^*)$. El sesgo es $-(1 - \lambda)\beta_1$, siempre hacia cero.

Si en cambio se observa $y + v$, con $v$ un error de medición independiente de media cero, la pendiente sigue siendo insesgada y solo crece su varianza.

## Cómo usar la visualización

Cada muestra genera $x^*$ normal estándar y $y$ con pendiente verdadera $\beta_1 = 2$. El selector elige qué variable se mide con error. En el panel izquierdo, con error en $x$, cada punto aparece en su valor medido y un segmento lo une con su valor verdadero; se comparan la recta con los valores verdaderos y la recta con los medidos. El panel derecho acumula ambas pendientes, con la marca $\lambda\beta_1$ sobre la fila de la medida.

Sube $\sigma_u$ y observa cómo la nube de pendientes medidas se aleja de 2 hacia cero. Cambia el error a la respuesta y observa que ambas nubes quedan centradas en 2.

## Ejemplo

El nitrógeno aplicado tiene varianza $\sigma_{x^*}^2 = 400$ (kg/ha)², y la dosis reportada difiere de la real con desviación $\sigma_u = 10$ kg/ha. El efecto verdadero es $\beta_1 = 0.05$ t/ha por kg.

1. Varianza del error de medición: $\sigma_u^2 = 100$.
2. Confiabilidad: $\lambda = 400/(400 + 100) = 0.8$.
3. Pendiente esperada con la dosis reportada: $0.8 \times 0.05 = 0.04$ t/ha por kg.
4. El efecto se subestima en 20 %. Para 100 kg adicionales se predecirían 4 t/ha en lugar de 5.
5. Si se conoce $\lambda$ por un estudio de validación, la corrección es dividir: $0.04/0.8 = 0.05$.

:::figura[Confiabilidad de un medio: con σᵤ = 1, λ = 0.5 y la pendiente medida se centra en 1.02, la mitad de la verdadera 2; la pendiente con valores verdaderos queda en 2.01.]{componente="RegressionPlayground"}
```yaml
modo: error-de-medicion
valores:
  donde: 0
  error: 1
  n: 50
```
:::

## Propiedades

- **Siempre hacia cero:** con error clásico en un solo predictor, $|\operatorname{plim}\hat\beta_1| \le |\beta_1|$.
- **Inconsistente:** el sesgo no disminuye con $n$.
- **Error en la respuesta:** no sesga la pendiente; se suma a $\varepsilon$ y solo aumenta la varianza.
- **Varios predictores:** el error en uno contamina a los demás coeficientes si están correlacionados con él, y el sesgo puede tener cualquier dirección.
- **Correcciones:** dividir entre $\lambda$ estimada, usar variables instrumentales o modelos que reconocen error en ambas variables, como la regresión de Deming.

:::figura[Error en la respuesta: con desviación 1.5 en y, las dos nubes se centran en 2 (2.03 y 2.01); la medida solo es más dispersa.]{componente="RegressionPlayground"}
```yaml
modo: error-de-medicion
valores:
  donde: 1
  error: 1.5
  n: 50
```
:::

## Errores comunes

- **Tratar ambos errores como equivalentes.** El error en $x$ sesga; el error en $y$ no.
- **Pensar que más datos lo corrigen.** La pendiente atenuada se estima con más precisión, no con menos sesgo.
- **Concluir que un efecto chico es irrelevante.** Con una medición poco confiable, el efecto real puede ser mucho mayor.
- **Aplicar la corrección $1/\lambda$ con un error que no es clásico.** Si el error depende del valor verdadero, como en la sobrestimación sistemática, la fórmula no aplica.

:::figura[Error chico, sesgo chico pero visible: con σᵤ = 0.3 y n = 200, λ = 0.92 y la pendiente medida se centra en 1.84; la nube es angosta, pero no alrededor de 2.]{componente="RegressionPlayground"}
```yaml
modo: error-de-medicion
valores:
  donde: 0
  error: 0.3
  n: 200
```
:::

## Conexiones

El error de medición viola el supuesto de los [[minimos-cuadrados-ordinarios]] de que el predictor no está correlacionado con el error: el error de medición $u$ aparece en ambos. Por eso comparte mecanismo con el [[sesgo-por-variable-omitida]], y como él no se corrige con más datos.

## Formulario

:::formula[Modelo con predictor medido con error]
$$
y = \beta_0 + \beta_1 x^* + \varepsilon, \qquad x = x^* + u
$$

- $x^*$: valor verdadero del predictor.
- $x$: valor medido.
- $u$: error de medición, independiente de $x^*$ y de $\varepsilon$.
- $\beta_0, \beta_1$: coeficientes verdaderos.
- $\varepsilon$: error del modelo.
:::

:::formula[Atenuación]
$$
\operatorname{plim}_{n\to\infty}\hat\beta_1 = \lambda\,\beta_1
$$

- $\hat\beta_1$: pendiente de mínimos cuadrados de $y$ sobre $x$.
- $n$: tamaño de muestra.
- $\lambda$: razón de confiabilidad.
:::

:::formula[Razón de confiabilidad]
$$
\lambda = \frac{\sigma_{x^*}^2}{\sigma_{x^*}^2 + \sigma_u^2}
$$

- $\sigma_{x^*}^2$: varianza del predictor verdadero.
- $\sigma_u^2$: varianza del error de medición.
:::

:::formula[Sesgo de atenuación]
$$
\operatorname{plim}\hat\beta_1 - \beta_1 = -(1 - \lambda)\,\beta_1
$$

- $\beta_1$: pendiente verdadera.
- $\lambda$: razón de confiabilidad.
:::
