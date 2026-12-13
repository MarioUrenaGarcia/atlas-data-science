---
id: hipotesis-nula-y-alternativa
titulo: Hipótesis nula y alternativa
titulo_en: Null and alternative hypotheses
alias:
  - H0 y H1
  - hipótesis estadística
modulo: 6
submodulo: '6.4'
orden: 1
nivel: basico
prerrequisitos:
  - distribucion-muestral
etiquetas:
  - inferencia
  - pruebas de hipótesis
  - decisión
  - hipótesis
resumen: >
  Una prueba de hipótesis contrasta dos afirmaciones sobre un parámetro: la nula, que se mantiene salvo que
  los datos la contradigan, y la alternativa, que es lo que se quiere mostrar.
formula: 'H_0: \theta \in \Theta_0\qquad \text{frente a}\qquad H_1: \theta \in \Theta_1,\quad \Theta_0 \cap \Theta_1 = \varnothing'
visualizacion:
  componente: HypothesisTestViz
  parametros:
    modo: potencia
    efecto: 0.5
    n: 16
    verdad: nula
referencias:
  - clave: casella-berger
    capitulo: '8'
  - clave: wasserman
  - clave: degroot
publicado: true
---

## Intuición

Un juicio parte de la presunción de inocencia: el acusado se considera inocente salvo que las pruebas lo contradigan más allá de una duda razonable. Una prueba de hipótesis funciona igual. La **hipótesis nula** $H_0$ es la afirmación por defecto, típicamente "no hay efecto" o "el proceso cumple la especificación". La **hipótesis alternativa** $H_1$ es la que se busca respaldar con evidencia.

Los datos nunca prueban que $H_0$ sea cierta; a lo sumo indican que son incompatibles con ella. Por eso las dos hipótesis no se tratan de forma simétrica: se controla la probabilidad de rechazar $H_0$ cuando es verdadera y se acepta que, con pocos datos, muchas veces no se podrá rechazar aunque sea falsa. Elegir cuál afirmación va en cada lugar es una decisión de diseño que depende de qué error es más grave.

## Definición

:::definicion[Hipótesis de una prueba]
Sea $\theta \in \Theta$ el parámetro de un modelo. Una prueba contrasta
$$
H_0: \theta \in \Theta_0\qquad \text{frente a}\qquad H_1: \theta \in \Theta_1,
$$
con $\Theta_0$ y $\Theta_1$ disjuntos. Una hipótesis es **simple** si su conjunto tiene un solo valor y **compuesta** si tiene varios.
:::

La decisión se toma con un estadístico de prueba: si cae en la región de rechazo se rechaza $H_0$ a favor de $H_1$; si no, no se rechaza $H_0$, lo cual no equivale a aceptarla como cierta.

:::nota[Qué significa cada símbolo]
- $H_0$: hipótesis nula; $H_1$: hipótesis alternativa.
- $\theta$: parámetro; $\Theta$: conjunto de valores posibles.
- $\Theta_0$, $\Theta_1$: valores del parámetro bajo cada hipótesis; $\varnothing$: conjunto vacío.
:::

## Cómo usar la visualización

Se simulan estudios con datos generados bajo la hipótesis nula (media 0). La curva azul es la distribución del estadístico si $H_0$ es cierta; la naranja, si fuera cierta la alternativa con efecto 0.5. Los puntos son estudios simulados; los rojos son rechazos.

Experimentos sugeridos:

1. Con datos bajo la nula, alrededor de 5 % de los estudios rechazan: son decisiones equivocadas aunque $H_0$ sea verdadera.
2. Cambiar a datos bajo la alternativa: ahora rechazar es lo correcto y ocurre en cerca de la mitad de los estudios.
3. Subir $n$ con datos bajo la alternativa: las dos curvas se separan y los rechazos aumentan.

## Ejemplo

Una empacadora afirma que sus bolsas pesan en promedio 500 g. Un inspector pesa 25 bolsas, con $\sigma = 6$ g conocida.

1. $H_0: \mu = 500$ (la afirmación del fabricante); $H_1: \mu \ne 500$.
2. Si el inspector solo se preocupa por bolsas con menos producto: $H_1: \mu < 500$.
3. Con $\bar{x} = 497.8$, el estadístico es $z = (497.8 - 500)/(6/5) = -1.83$.
4. Con alternativa bilateral no se rechaza al 5 % ($|z| < 1.96$); con alternativa $\mu < 500$ sí ($z < -1.645$).
5. La formulación de $H_1$ debe fijarse antes de ver los datos.

:::figura[El caso del inspector: efecto de unas 0.35 desviaciones con 25 bolsas y alternativa de cola izquierda.]{componente="HypothesisTestViz"}
```yaml
modo: potencia
efecto: -0.35
n: 25
colas: menor
verdad: alternativa
```
:::

## Propiedades

- **Asimetría:** se controla la probabilidad de rechazar $H_0$ siendo cierta; la de no rechazarla siendo falsa depende del tamaño de muestra.
- **Simples y compuestas:** "$\mu = 500$" es simple; "$\mu \le 500$" es compuesta.
- **Igualdad en la nula:** por convención, la igualdad va en $H_0$, porque permite calcular la distribución del estadístico.
- **Hipótesis sobre el modelo:** también pueden referirse a la forma de la distribución, como en las pruebas de normalidad.

:::figura[Con 100 bolsas el mismo efecto se detecta casi siempre: más datos dan más capacidad de rechazar una nula falsa.]{componente="HypothesisTestViz"}
```yaml
modo: potencia
efecto: -0.35
n: 100
colas: menor
verdad: alternativa
```
:::

## Errores comunes

- **Decir que se "acepta" $H_0$.** No rechazarla solo indica falta de evidencia en su contra.
- **Plantear la hipótesis después de ver los datos.** Elegir la dirección a la vista de los resultados invalida el nivel de significancia.
- **Poner en $H_1$ lo que se quiere que no ocurra.** La carga de la prueba recae sobre $H_1$; lo que se quiere demostrar va ahí.

:::figura[Datos generados bajo la nula: con 9 observaciones y nivel 0.05, en promedio uno de cada veinte estudios rechaza por azar (en estos 400, el 3 %).]{componente="HypothesisTestViz"}
```yaml
modo: potencia
efecto: 0.5
n: 9
verdad: nula
```
:::

## Conexiones

La prueba compara las hipótesis mediante un [[estadistico-de-prueba]] y una [[region-de-rechazo-y-valor-critico]], lo que da lugar al [[error-tipo-i-y-error-tipo-ii]]. Su cálculo se basa en la [[distribucion-muestral]] del estadístico bajo $H_0$.

## Formulario

:::formula[Hipótesis]
$$
H_0: \theta \in \Theta_0\qquad \text{frente a}\qquad H_1: \theta \in \Theta_1
$$

- $H_0$, $H_1$: hipótesis nula y alternativa; $\theta$: parámetro; $\Theta_0$, $\Theta_1$: conjuntos disjuntos de valores del parámetro.
:::

:::formula[Ejemplo bilateral para una media]
$$
H_0: \mu = \mu_0\qquad H_1: \mu \ne \mu_0
$$

- $\mu$: media de la población; $\mu_0$: valor de referencia.
:::
