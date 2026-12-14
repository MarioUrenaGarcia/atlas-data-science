---
id: elicitacion-de-priors
titulo: Elicitación de priors
titulo_en: Prior elicitation
alias:
  - elicitación de expertos
  - construcción de priors informativos
modulo: 7
submodulo: '7.1'
orden: 18
nivel: intermedio
prerrequisitos:
  - modelo-beta-binomial
  - cuantiles-cuartiles-deciles-y-percentiles
etiquetas:
  - elección del prior
  - conocimiento experto
  - cuantiles
  - prior informativo
resumen: >
  Proceso de traducir el conocimiento de un experto a una distribución a priori, normalmente pidiendo
  cuantiles o rangos plausibles y ajustando una familia que los reproduzca.
formula: 'F_{a,b}^{-1}(0.5) = m,\qquad F_{a,b}^{-1}(0.9) = q'
visualizacion:
  componente: PriorLab
  parametros:
    modo: elicitacion
    mediana: 0.3
    p90: 0.5
    contexto: 'Una oncóloga opina sobre la tasa de respuesta de un tratamiento: "lo más probable es alrededor de 30 %, y estoy 90 % segura de que no pasa de 50 %".'
referencias:
  - clave: gelman-bda
  - clave: mcelreath
  - clave: degroot
publicado: true
---

## Intuición

Antes de un ensayo clínico, una oncóloga con años de experiencia tiene una opinión bien fundada sobre la tasa de respuesta de un tratamiento parecido a otros que conoce. Pedirle "los parámetros de una beta" no sirve: nadie piensa en $a$ y $b$. Pero sí puede responder preguntas concretas: "¿cuál es el valor más creíble?", "¿qué valor le sorprendería que se superara?".

La elicitación convierte esas respuestas en una distribución. Si la oncóloga dice que la mediana es 30 % y que está 90 % segura de que no pasa de 50 %, se busca la beta que tenga exactamente esa mediana y ese percentil 90. El resultado, $\operatorname{Beta}(3.26, 7.19)$, equivale a haber observado unos 10 pacientes: una opinión informativa pero no dominante.

Preguntar por cuantiles funciona mejor que preguntar por medias o varianzas, porque las personas razonan con más acierto sobre probabilidades de eventos ("¿más de 50 %?") que sobre momentos.

## Definición

:::definicion[Elicitación de un prior]
Elicitar un prior es obtener de una o varias personas expertas afirmaciones de probabilidad sobre cantidades observables o sobre el parámetro, y elegir una distribución $p(\theta)$, usualmente dentro de una familia paramétrica, que las reproduzca de forma aproximada o exacta.
:::

Para una proporción con familia beta y dos cuantiles declarados, se resuelve
$$
F_{a,b}^{-1}(0.5) = m, \qquad F_{a,b}^{-1}(0.9) = q,
$$
donde $F_{a,b}^{-1}$ es la función cuantil de una $\operatorname{Beta}(a, b)$; $m$ es la mediana declarada y $q$ el valor que la experta cree que no se supera con probabilidad 0.9. Con $m < q$ hay una única solución.

Una forma de resolverlo es parametrizar por la concentración $c = a + b$: para cada $c$ se ajusta la media para que la mediana sea $m$, y luego se busca $c$ por bisección hasta que el percentil 90 sea $q$. Más concentración acerca el percentil 90 a la mediana.

## Cómo usar la visualización

La curva es la beta del intento actual de la búsqueda; la zona sombreada contiene la mitad de la probabilidad, a la izquierda de la mediana, y la línea ámbar marca el percentil 90 declarado. La marca corta sobre el eje es el percentil 90 de la beta actual. Los controles cambian la mediana y el percentil 90 declarados.

Experimentos sugeridos:

1. Reproduce la búsqueda y observa cómo la marca corta se acerca a la línea ámbar mientras la sombra sigue cubriendo la mitad.
2. Acerca el percentil 90 a la mediana (por ejemplo, 0.35) y observa que $a + b$ crece: más certeza equivale a más observaciones previas.
3. En la figura de propiedades la experta es más vaga (percentil 90 en 0.7); compara el tamaño de muestra equivalente.

## Ejemplo

Declaraciones: mediana $m = 0.30$ y percentil 90 $q = 0.50$.

1. La búsqueda converge a $\operatorname{Beta}(3.26,\ 7.19)$.
2. Comprobación: su mediana es $0.300$ y su percentil 90 es $0.500$.
3. Media del prior: $3.26/10.45 = 0.312$, algo mayor que la mediana por la asimetría a la derecha.
4. Tamaño de muestra equivalente: $a + b = 10.45$ pacientes.
5. Retroalimentación a la experta: con este prior, $P(p < 0.15) = 0.114$; si eso le parece demasiado, se ajustan las declaraciones y se repite.

:::figura[Mediana 0.30 y percentil 90 en 0.50: Beta(3.26, 7.19)]{componente="PriorLab"}
```yaml
modo: elicitacion
mediana: 0.3
p90: 0.5
```
:::

## Propiedades

- **Dos números bastan para dos parámetros.** Con más cuantiles declarados se ajusta por mínimos cuadrados y la discrepancia indica si la familia es adecuada.
- **Preguntar por observables.** A veces es más natural preguntar por resultados futuros ("de 20 pacientes, ¿cuántos responderían?") y deducir el prior a partir de la predictiva previa.
- **Varios expertos.** Las opiniones se combinan con una mezcla (agregación lineal) o promediando log-densidades (agregación logarítmica).
- **Retroalimentación.** Mostrar consecuencias del prior ajustado (otros cuantiles, predicciones) permite detectar inconsistencias.

Si la experta solo puede asegurar que no pasa de 70 % (misma mediana), el ajuste es $\operatorname{Beta}(0.97,\ 1.89)$, con media $0.341$ y apenas $2.86$ observaciones equivalentes.

:::figura[Una experta más vaga: percentil 90 en 0.70 da un prior equivalente a menos pacientes]{componente="PriorLab"}
```yaml
modo: elicitacion
mediana: 0.3
p90: 0.7
```
:::

## Errores comunes

- **Pedir directamente la media y la desviación.** Las personas suelen subestimar la dispersión; los intervalos elicitados así son demasiado angostos.
- **Anclar en el primer número.** La experta tiende a quedarse cerca de su primera respuesta; conviene pedir primero los extremos y luego la mediana.
- **Usar datos del estudio para elicitar.** Si la experta ya vio los resultados, el prior incorpora los datos y se cuentan dos veces.

## Conexiones

Produce una [[distribucion-a-priori]] informativa, a menudo de la familia del [[modelo-beta-binomial]], a partir de [[cuantiles-cuartiles-deciles-y-percentiles|cuantiles]] declarados. Su impacto se evalúa con la [[sensibilidad-al-prior]] y contrasta con los [[priors-no-informativos]], que evitan usar conocimiento específico.

## Formulario

:::formula[Ajuste por dos cuantiles]
$$
F_{a,b}^{-1}(0.5) = m, \qquad F_{a,b}^{-1}(0.9) = q
$$
- $F_{a,b}^{-1}$: función cuantil de la $\operatorname{Beta}(a, b)$.
- $m$: mediana declarada; $q$: percentil 90 declarado, con $m < q$.
:::

:::formula[Reparametrización por media y concentración]
$$
a = \mu c, \qquad b = (1 - \mu) c
$$
- $\mu = a/(a + b)$: media del prior.
- $c = a + b$: concentración o tamaño de muestra equivalente.
:::

:::formula[Agregación lineal de expertos]
$$
p(\theta) = \sum_{j=1}^{J} w_j\, p_j(\theta), \qquad \sum_{j} w_j = 1
$$
- $p_j$: prior elicitado de la experta $j$; $J$: número de expertas.
- $w_j \geq 0$: peso de cada opinión.
:::
