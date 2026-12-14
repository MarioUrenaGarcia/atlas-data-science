---
id: comparacion-bayesiana-de-modelos
titulo: Comparación bayesiana de modelos
titulo_en: Bayesian model comparison
alias:
  - probabilidades posteriores de modelos
  - selección bayesiana de modelos
modulo: 7
submodulo: '7.1'
orden: 28
nivel: intermedio
prerrequisitos:
  - factor-de-bayes
relaciones:
  - tipo: generaliza
    id: factor-de-bayes
  - tipo: relacionado
    id: promedio-bayesiano-de-modelos
etiquetas:
  - comparación de modelos
  - evidencia
  - navaja de Occam
  - selección de modelos
resumen: >
  Asignación de probabilidades posteriores a un conjunto de modelos rivales a partir de sus evidencias y
  sus probabilidades previas. Penaliza de forma automática la complejidad innecesaria.
formula: 'P(M_j \mid y) = \frac{p(y \mid M_j)\,P(M_j)}{\sum_i p(y \mid M_i)\,P(M_i)}'
visualizacion:
  componente: ModelLab
  parametros:
    modo: comparacion
    modelos:
      - nombre: indiferencia
        valor: 0.5
      - nombre: abierto
        a: 1
        b: 1
      - nombre: preferencia
        a: 8
        b: 2
    datos: [1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1]
    contexto: 'Prueba de un empaque nuevo con 40 clientes; 27 lo prefieren. Tres modelos de la proporción que lo prefiere: indiferencia (p = 0.5), abierto (uniforme) y preferencia clara (Beta(8, 2)).'
referencias:
  - clave: gelman-bda
  - clave: mcelreath
  - clave: bishop
    capitulo: '3.4'
publicado: true
---

## Intuición

Una empresa prueba un empaque nuevo con 40 clientes. El equipo de diseño tiene tres hipótesis: que a la gente le da igual ($p = 0.5$ exactamente), que no se sabe nada de antemano (cualquier proporción), o que hay una preferencia clara por el empaque nuevo (proporciones altas, alrededor de 0.8).

La comparación bayesiana trata a cada hipótesis como un modelo y le asigna una probabilidad. Al principio, cada una vale un tercio. Con cada cliente, los modelos que predijeron mejor su respuesta ganan probabilidad y los otros la pierden. El resultado final no es "el modelo verdadero", sino cuánto creer en cada uno.

La comparación tiene una navaja de Occam incorporada: el modelo "abierto" puede explicar cualquier resultado, pero por eso reparte su probabilidad entre muchos datos posibles y predice cada uno peor. Un modelo más específico que acierta gana más.

## Definición

:::definicion[Probabilidad posterior de un modelo]
Para modelos $M_1, \dots, M_J$ con probabilidades previas $P(M_j)$ y evidencias $p(y \mid M_j)$,
$$
P(M_j \mid y) = \frac{p(y \mid M_j)\,P(M_j)}{\sum_{i=1}^{J} p(y \mid M_i)\,P(M_i)}.
$$
:::

donde $y$ son los datos; $J$ es el número de modelos; $p(y \mid M_j) = \int p(y \mid \theta_j, M_j)\,p(\theta_j \mid M_j)\,d\theta_j$ es la evidencia del modelo $j$; $\theta_j$ sus parámetros.

Para datos binarios en orden con $s$ éxitos en $k$ ensayos: un modelo puntual tiene evidencia $p_0^{s}(1-p_0)^{k-s}$ y un modelo $\operatorname{Beta}(a, b)$ tiene $B(a + s,\ b + k - s)/B(a, b)$, con $B$ la función beta.

## Cómo usar la visualización

Cada curva es la probabilidad posterior de un modelo después de cada cliente; las tres suman 1 en todo momento. Las lecturas dan los valores actuales y la probabilidad previa.

Experimentos sugeridos:

1. Avanza los primeros 10 clientes (7 prefieren el nuevo) y observa que "preferencia" ya lidera con 0.417.
2. Observa que "abierto" casi nunca lidera: compite con dos modelos más específicos.
3. Al final, "indiferencia" queda en 0.152: los datos se alejan de 0.5, pero no tanto como para descartarlo.

## Ejemplo

Datos: 27 de 40 clientes prefieren el empaque nuevo. Probabilidades previas iguales.

1. Evidencias (en escala logarítmica): indiferencia $40 \log 0.5$; abierto $\log B(28, 14)$; preferencia $\log B(35, 15) - \log B(8, 2)$.
2. Probabilidades posteriores: indiferencia $0.152$, abierto $0.339$ y preferencia $0.509$.
3. Factor de Bayes de preferencia contra abierto: $0.509/0.339 = 1.50$.
4. Con 10 clientes (7 a favor): $0.329$, $0.255$ y $0.417$.

:::figura[Cuarenta clientes: probabilidades posteriores de los tres modelos]{componente="ModelLab"}
```yaml
modo: comparacion
modelos:
  - nombre: indiferencia
    valor: 0.5
  - nombre: abierto
    a: 1
    b: 1
  - nombre: preferencia
    a: 8
    b: 2
datos: [1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1]
```
:::

## Propiedades

- **Navaja de Occam automática.** La evidencia es la verosimilitud promedio bajo el prior; un modelo flexible la diluye entre muchos resultados posibles.
- **Consistencia.** Si uno de los modelos es el verdadero, su probabilidad posterior tiende a 1 cuando crecen los datos (con priors propios y regularidad).
- **Relación con criterios de información.** Para muestras grandes, $-2 \log p(y \mid M) \approx \text{BIC}$, de modo que comparar evidencias se parece a comparar BIC.
- **Depende de las probabilidades previas de los modelos** y, sobre todo, de los priors de los parámetros dentro de cada modelo.
- **Alternativas predictivas.** Cuando interesa predecir más que identificar el modelo verdadero, se usan criterios como WAIC o la validación cruzada, que dependen menos del prior.

:::figura[Con solo 10 clientes las tres hipótesis siguen abiertas]{componente="ModelLab"}
```yaml
modo: comparacion
modelos:
  - nombre: indiferencia
    valor: 0.5
  - nombre: abierto
    a: 1
    b: 1
  - nombre: preferencia
    a: 8
    b: 2
datos: [1, 0, 1, 1, 0, 1, 1, 0, 1, 1]
```
:::

## Errores comunes

- **Elegir el mejor modelo y olvidar los demás.** Una probabilidad de 0.51 no justifica tratar al modelo como cierto; el [[promedio-bayesiano-de-modelos]] conserva la incertidumbre.
- **Comparar modelos con priors vagos sin pensar.** Ensanchar el prior de un modelo baja su evidencia aunque su ajuste sea igual de bueno.
- **Suponer que uno de los modelos es verdadero.** Las probabilidades son relativas al conjunto considerado; si todos son malos, el "mejor" puede ser muy malo.

## Conexiones

Generaliza el [[factor-de-bayes]] a varios modelos usando la [[evidencia-o-verosimilitud-marginal]]. Sus probabilidades son los pesos del [[promedio-bayesiano-de-modelos]]. Los modelos del ejemplo son casos del [[modelo-beta-binomial]].

## Formulario

:::formula[Probabilidad posterior de un modelo]
$$
P(M_j \mid y) = \frac{p(y \mid M_j)\,P(M_j)}{\sum_{i=1}^J p(y \mid M_i)\,P(M_i)}
$$
- $P(M_j)$: probabilidad previa; $p(y \mid M_j)$: evidencia.
- $J$: número de modelos.
:::

:::formula[Evidencias para datos binarios]
$$
p(y \mid p = p_0) = p_0^{s}(1 - p_0)^{k - s}, \qquad p(y \mid \operatorname{Beta}(a, b)) = \frac{B(a + s,\ b + k - s)}{B(a, b)}
$$
- $s$: éxitos; $k$: ensayos; $p_0$: valor fijo.
- $B$: función beta; $a, b$: parámetros del prior.
:::

:::formula[Aproximación BIC]
$$
-2 \log p(y \mid M) \approx -2 \log p(y \mid \hat{\theta}, M) + d \log n
$$
- $\hat{\theta}$: estimador de máxima verosimilitud.
- $d$: número de parámetros; $n$: tamaño de muestra.
:::
