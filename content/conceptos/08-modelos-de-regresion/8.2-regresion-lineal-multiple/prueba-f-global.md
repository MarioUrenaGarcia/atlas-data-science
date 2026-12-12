---
id: prueba-f-global
titulo: Prueba F global
titulo_en: Overall F test
alias:
  - prueba F de significancia de la regresión
  - F de la regresión
modulo: 8
submodulo: '8.2'
orden: 7
nivel: intermedio
prerrequisitos:
  - regresion-lineal-multiple-en-forma-matricial
  - suma-de-cuadrados-total-explicada-y-residual
  - distribucion-f-de-snedecor
relaciones:
  - tipo: generaliza
    id: inferencia-sobre-los-coeficientes
etiquetas:
  - prueba de hipótesis
  - distribución F
  - análisis de varianza
  - significancia
  - regresión múltiple
resumen: >
  Prueba si todas las pendientes de una regresión valen cero a la vez, comparando la variación explicada
  por grado de libertad con la residual. Bajo la hipótesis nula, el cociente sigue una distribución F.
formula: 'F = \frac{\text{SSR}/(p - 1)}{\text{SSE}/(n - p)} \sim F_{p-1,\,n-p} \text{ bajo } H_0\colon \beta_1 = \cdots = \beta_{p-1} = 0'
visualizacion:
  componente: RegressionPlayground
  parametros:
    modo: prueba-f
    prueba: global
    valores:
      b1: 1
      b2: 0
      b3: 0
      n: 30
      ruido: 1.5
    casos:
      - nombre: 'Un efecto real'
        descripcion: 'Con efecto 1 en la primera variable y ninguno en las otras dos, la prueba rechaza en la mayoría de las muestras.'
        valores: {b1: 1, b2: 0, b3: 0, n: 30, ruido: 1.5}
      - nombre: 'Ningún efecto'
        descripcion: 'Con las tres pendientes en cero, los estadísticos siguen la curva F y cerca del 5 % pasa el valor crítico.'
        valores: {b1: 0, b2: 0, b3: 0, n: 30, ruido: 1.5}
      - nombre: 'Efecto pequeño'
        descripcion: 'Con efecto 0.3 y 30 observaciones, la prueba rechaza pocas veces aunque el efecto existe.'
        valores: {b1: 0.3, b2: 0, b3: 0, n: 30, ruido: 1.5}
referencias:
  - clave: james-isl
    capitulo: '3.2'
  - clave: montgomery-doe
publicado: true
---

## Intuición

Un hospital ajusta el tiempo de recuperación de sus pacientes con tres variables: edad, horas de cirugía y número de medicamentos. Antes de interpretar cada coeficiente, la pregunta más básica es si el modelo sirve de algo: ¿alguna de las tres variables se relaciona con la recuperación, o todo lo que el ajuste parece explicar es azar?

La **prueba F global** responde comparando dos varianzas. La parte explicada por el modelo, dividida entre el número de pendientes, mide cuánto aporta cada una en promedio. La parte residual, dividida entre sus grados de libertad, mide el ruido. Si ninguna variable importa, la parte explicada es solo ruido que el ajuste capturó por azar y las dos varianzas se parecen: el cociente ronda 1. Si alguna importa, la parte explicada es mucho mayor y el cociente crece.

La distribución F dice qué tan grande puede ser el cociente por puro azar. Un cociente que casi nunca se daría bajo la hipótesis nula es evidencia de que al menos una variable importa, aunque no dice cuál.

## Definición

:::definicion[Prueba F global]
En el modelo $\mathbf{y} = \mathbf{X}\boldsymbol\beta + \boldsymbol\varepsilon$ con ordenada, $p$ coeficientes y errores normales independientes de varianza $\sigma^2$, se prueba $H_0\colon \beta_1 = \cdots = \beta_{p-1} = 0$ contra que alguna sea distinta de cero con
$$
F = \frac{\text{SSR}/(p - 1)}{\text{SSE}/(n - p)}.
$$
Bajo $H_0$, $F \sim F_{p-1,\,n-p}$; se rechaza al nivel $\alpha$ si $F > F_{1-\alpha;\,p-1,\,n-p}$, y el valor p es $P(F_{p-1,\,n-p} \ge F)$.
:::

donde SSR es la suma de cuadrados explicada, SSE la residual, $n$ el número de observaciones, $p - 1$ el número de pendientes, $F_{p-1,\,n-p}$ la distribución F de Snedecor con esos grados de libertad y $F_{1-\alpha;\,p-1,\,n-p}$ su cuantil.

En términos de la R cuadrada, $F = \dfrac{R^2/(p - 1)}{(1 - R^2)/(n - p)}$.

## Cómo usar la visualización

Cada paso de la reproducción simula una muestra nueva del modelo con tres variables y calcula su estadístico F; el punto naranja marca el último y el histograma azul acumula todos. La curva es la distribución F bajo la hipótesis nula, y la zona roja, a la derecha del valor crítico, la región de rechazo al 5 %. El panel cuenta en cuántas muestras se rechaza. La vista abre con 100 muestras; el botón agrega 200 más.

Carga el caso sin efectos y compara el histograma con la curva. Observa la fracción de rechazos con un efecto real. Sube el número de observaciones con el efecto pequeño.

## Ejemplo

Con los cinco departamentos de la forma matricial: $n = 5$, $p = 3$, $\text{SST} = 4520$ y $\text{SSE} = 40$.

1. $\text{SSR} = 4520 - 40 = 4480$.
2. Cuadrado medio de la regresión: $4480/2 = 2240$. Cuadrado medio residual: $40/(5 - 3) = 20$.
3. $F = 2240/20 = 112$ con 2 y 2 grados de libertad.
4. El valor crítico al 5 % es $F_{0.95;\,2,\,2} = 19$, así que se rechaza $H_0$; el valor p es cercano a 0.009.
5. Con la R cuadrada: $R^2 = 4480/4520 \approx 0.991$ y $F = (0.991/2)/(0.009/2) \approx 112$.

:::figura[Ningún efecto: con las tres pendientes en cero, el histograma sigue la curva F con 3 y 26 grados de libertad y solo 5 de las 100 muestras iniciales rechazan.]{componente="RegressionPlayground"}
```yaml
modo: prueba-f
prueba: global
valores:
  b1: 0
  b2: 0
  b3: 0
  n: 30
  ruido: 1.5
```
:::

## Propiedades

- **Una sola prueba para muchas pendientes:** controla el error tipo I en $\alpha$, cosa que no logran varias pruebas t por separado.
- **Relación con la t:** con una sola pendiente, $F = t^2$ y las dos pruebas coinciden.
- **Tabla de análisis de varianza:** las sumas, sus grados de libertad y los cuadrados medios se organizan en la tabla de la regresión.
- **Potencia:** crece con el tamaño de los efectos, con $n$ y con menos ruido.
- **Requiere normalidad para ser exacta:** con muestras grandes es aproximadamente válida sin ella.

:::figura[Muestra grande y efecto pequeño: con 100 observaciones y efecto 0.3, 29 de las 100 muestras iniciales rechazan.]{componente="RegressionPlayground"}
```yaml
modo: prueba-f
prueba: global
valores:
  b1: 0.3
  b2: 0
  b3: 0
  n: 100
  ruido: 1.5
```
:::

## Errores comunes

- **Concluir que todas las variables importan.** Rechazar dice que al menos una pendiente es distinta de cero, no cuáles.
- **Seguir con pruebas t aunque la F no rechace.** Si el modelo en conjunto no es significativo, una t significativa aislada es sospechosa de azar.
- **Confundir significancia con buen ajuste.** Con muchos datos, una F significativa puede venir con una R cuadrada muy baja.
- **Olvidar la ordenada.** La prueba global no incluye a $\beta_0$; probarla junto con las pendientes es otra pregunta.

:::figura[Pocos datos: con 15 observaciones y efecto 0.5 en una variable, solo 16 de las 100 muestras iniciales rechazan, aunque el efecto existe.]{componente="RegressionPlayground"}
```yaml
modo: prueba-f
prueba: global
valores:
  b1: 0.5
  b2: 0
  b3: 0
  n: 15
  ruido: 1.5
```
:::

## Conexiones

Compara las partes de la [[suma-de-cuadrados-total-explicada-y-residual]] de la [[regresion-lineal-multiple-en-forma-matricial]] con la [[distribucion-f-de-snedecor]]. Generaliza la prueba t de la [[inferencia-sobre-los-coeficientes]] a varias pendientes y es un caso de las [[pruebas-f-parciales]].

## Formulario

:::formula[Estadístico F global]
$$
F = \frac{\text{SSR}/(p - 1)}{\text{SSE}/(n - p)}
$$

- SSR: suma explicada; SSE: suma residual; $p$: coeficientes; $n$: observaciones.
:::

:::formula[Distribución bajo la hipótesis nula]
$$
F \sim F_{p-1,\,n-p}
$$

- $F_{p-1,\,n-p}$: distribución F de Snedecor con $p - 1$ y $n - p$ grados de libertad.
:::

:::formula[En términos de la R cuadrada]
$$
F = \frac{R^2/(p - 1)}{(1 - R^2)/(n - p)}
$$

- $R^2$: coeficiente de determinación.
:::
