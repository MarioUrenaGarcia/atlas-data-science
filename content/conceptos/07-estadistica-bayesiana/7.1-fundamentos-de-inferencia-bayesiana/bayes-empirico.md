---
id: bayes-empirico
titulo: Bayes empírico
titulo_en: Empirical Bayes
alias:
  - Bayes empírico paramétrico
  - máxima verosimilitud tipo II
  - evidencia maximizada
modulo: 7
submodulo: '7.1'
orden: 33
nivel: avanzado
prerrequisitos:
  - modelos-jerarquicos
  - evidencia-o-verosimilitud-marginal
relaciones:
  - tipo: contrasta
    id: modelos-jerarquicos
  - tipo: relacionado
    id: estimador-de-james-stein
etiquetas:
  - modelos multinivel
  - hiperparámetros
  - máxima verosimilitud marginal
  - incertidumbre subestimada
resumen: >
  Estrategia que estima los hiperparámetros del prior maximizando la verosimilitud marginal de los datos
  y luego los trata como conocidos. Es práctica, pero ignora la incertidumbre de esa estimación.
formula: '\hat{\eta} = \arg\max_\eta\, p(y \mid \eta) = \arg\max_\eta \int p(y \mid \theta)\,p(\theta \mid \eta)\,d\theta'
visualizacion:
  componente: HierarchyLab
  parametros:
    modo: bayes-empirico
    grupos:
      - nombre: Escuela A
        y: 28
        s: 15
      - nombre: Escuela B
        y: 8
        s: 10
      - nombre: Escuela C
        y: -3
        s: 16
      - nombre: Escuela D
        y: 7
        s: 11
      - nombre: Escuela E
        y: -1
        s: 9
      - nombre: Escuela F
        y: 1
        s: 11
      - nombre: Escuela G
        y: 18
        s: 10
      - nombre: Escuela H
        y: 12
        s: 18
    eje: efecto del curso en el puntaje
    tauMax: 30
    contexto: Efecto estimado de un curso de preparación en el puntaje de un examen de admisión en 8 escuelas, con su error estándar (ejemplo clásico de las ocho escuelas).
referencias:
  - clave: gelman-bda
    capitulo: '5.5'
  - clave: wasserman
  - clave: casella-berger
publicado: true
---

## Intuición

Ocho escuelas ofrecieron un curso de preparación para un examen de admisión y cada una estimó su efecto, con errores grandes. Un modelo jerárquico necesita saber cuánto difieren las escuelas entre sí ($\tau$). El enfoque bayesiano completo le pone un prior a $\tau$ y promedia sobre todos sus valores plausibles.

Bayes empírico toma un atajo: busca el valor de $\tau$ que hace más probables los datos observados y lo usa como si fuera conocido. Es como calibrar el prior con los propios datos y después olvidarse de que se calibró. Funciona bien cuando hay muchos grupos, porque entonces $\tau$ queda bien determinado.

Con ocho escuelas, en cambio, la verosimilitud de $\tau$ alcanza su máximo exactamente en $\tau = 0$. Bayes empírico concluye que todas las escuelas tienen el mismo efecto, 7.7 puntos, sin ninguna incertidumbre entre ellas. El análisis completo, que reconoce que $\tau$ podría valer 10 o 15, da a la escuela A una estimación de 11.3 con desviación 8.2.

## Definición

:::definicion[Bayes empírico paramétrico]
En un modelo $y \mid \theta \sim p(y \mid \theta)$, $\theta \mid \eta \sim p(\theta \mid \eta)$, se estima el hiperparámetro maximizando la verosimilitud marginal
$$
\hat{\eta} = \arg\max_\eta\, p(y \mid \eta), \qquad p(y \mid \eta) = \int p(y \mid \theta)\,p(\theta \mid \eta)\,d\theta,
$$
y se reporta la posterior condicional $p(\theta \mid y, \hat{\eta})$.
:::

donde $\theta$ son los parámetros de los grupos; $\eta$ los hiperparámetros (aquí $\mu$ y $\tau$); $p(y \mid \eta)$ la verosimilitud marginal o evidencia como función de $\eta$.

En el modelo jerárquico normal, $p(y \mid \mu, \tau) = \prod_j \mathcal{N}(y_j;\ \mu,\ s_j^2 + \tau^2)$; para cada $\tau$ el máximo en $\mu$ es la media de las $y_j$ ponderada por $1/(s_j^2 + \tau^2)$.

## Cómo usar la visualización

A la izquierda, un punto recorre el eje de $\tau$ y dibuja la verosimilitud marginal relativa a su máximo; el círculo marca el mejor valor encontrado. Al terminar, a la derecha aparecen las estimaciones de Bayes empírico (naranja) y de Bayes completo (azul) junto a los datos de cada escuela.

Experimentos sugeridos:

1. Sigue la búsqueda y observa que la verosimilitud es máxima en $\tau = 0$ y baja lentamente: valores hasta 10 son casi igual de verosímiles.
2. Al final, compara: todos los puntos naranjas coinciden en 7.7; los azules conservan diferencias.
3. Compara los semianchos de los intervalos de la escuela A en las lecturas: 0 con Bayes empírico y 16.1 con Bayes completo.

## Ejemplo

Ocho escuelas; Bayes completo con prior plano en $\mu$ y uniforme en $\tau \in [0, 30]$.

1. Bayes empírico: $\hat{\tau} = 0$, $\hat{\mu} = 7.7$; todas las escuelas reciben $7.7$ con desviación $0$ dado $\hat{\tau}$ (la incertidumbre restante es la de $\mu$, $4.1$, idéntica para todas).
2. Bayes completo: $\mathbb{E}[\tau \mid y] = 6.4$; escuela A $11.3 \pm 8.2$, escuela C $6.2 \pm 7.7$, escuela G $10.6 \pm 6.7$.
3. La diferencia proviene de que la verosimilitud marginal de $\tau$ es muy plana: con 8 grupos los datos no distinguen bien entre $\tau = 0$ y $\tau = 10$.

:::figura[Ocho escuelas: Bayes empírico elige τ = 0 y colapsa todas las estimaciones]{componente="HierarchyLab"}
```yaml
modo: bayes-empirico
grupos:
  - nombre: Escuela A
    y: 28
    s: 15
  - nombre: Escuela B
    y: 8
    s: 10
  - nombre: Escuela C
    y: -3
    s: 16
  - nombre: Escuela D
    y: 7
    s: 11
  - nombre: Escuela E
    y: -1
    s: 9
  - nombre: Escuela F
    y: 1
    s: 11
  - nombre: Escuela G
    y: 18
    s: 10
  - nombre: Escuela H
    y: 12
    s: 18
eje: efecto del curso en el puntaje
tauMax: 30
```
:::

## Propiedades

- **Equivale a Bayes completo con muchos grupos.** Cuando $J$ es grande la posterior de $\eta$ se concentra y fijarla en $\hat{\eta}$ casi no cambia nada.
- **Subestima la incertidumbre.** Trata $\hat{\eta}$ como conocido; con pocos grupos los intervalos son demasiado angostos.
- **Conexión con James-Stein.** El [[estimador-de-james-stein]] es un estimador de Bayes empírico para medias normales con $\tau$ estimado por momentos.
- **Máxima verosimilitud tipo II.** En aprendizaje automático, ajustar los hiperparámetros de un proceso gaussiano maximizando la evidencia es Bayes empírico.
- **Estimaciones en el borde.** Es frecuente que $\hat{\tau} = 0$ con pocos grupos, lo que anula toda diferencia entre ellos.

:::figura[Diez tiendas: con más grupos Bayes empírico ya no colapsa, aunque sus intervalos siguen siendo más angostos]{componente="HierarchyLab"}
```yaml
modo: bayes-empirico
grupos:
  - nombre: Centro
    y: 4.1
    s: 2.0
  - nombre: Norte
    y: -1.2
    s: 1.5
  - nombre: Sur
    y: 2.5
    s: 2.5
  - nombre: Plaza
    y: 6.8
    s: 3.0
  - nombre: Puerto
    y: 0.3
    s: 1.0
  - nombre: Valle
    y: 3.9
    s: 2.2
  - nombre: Lago
    y: -2.4
    s: 1.8
  - nombre: Mina
    y: 1.7
    s: 1.2
  - nombre: Bosque
    y: 5.2
    s: 2.8
  - nombre: Río
    y: 2.0
    s: 1.6
eje: cambio en ventas semanales (%)
tauMax: 6
```
:::

## Errores comunes

- **Usar los mismos datos para el prior y la posterior sin corregir.** Bayes empírico lo hace por diseño; hay que tener presente que los intervalos resultantes no incluyen la incertidumbre de $\hat{\eta}$.
- **Concluir que los grupos son iguales porque $\hat{\tau} = 0$.** Solo significa que los datos no permiten distinguir la variación real del ruido.
- **Confundirlo con un prior informativo.** El prior se ajusta con los datos actuales, no con información externa.

## Conexiones

Es una aproximación a los [[modelos-jerarquicos]] que maximiza la [[evidencia-o-verosimilitud-marginal]] en lugar de integrarla. Produce la [[contraccion-jerarquica]] con un $\tau$ fijo y se relaciona con el [[estimador-de-james-stein]] y los [[estimadores-de-contraccion]].

## Formulario

:::formula[Estimación de los hiperparámetros]
$$
\hat{\eta} = \arg\max_\eta\, p(y \mid \eta) = \arg\max_\eta \int p(y \mid \theta)\,p(\theta \mid \eta)\,d\theta
$$
- $\eta$: hiperparámetros; $\theta$: parámetros de los grupos.
- $p(y \mid \eta)$: verosimilitud marginal.
:::

:::formula[Verosimilitud marginal del modelo normal]
$$
p(y \mid \mu, \tau) = \prod_{j=1}^J \mathcal{N}(y_j;\ \mu,\ s_j^2 + \tau^2)
$$
- $y_j$, $s_j$: estimación y error del grupo $j$.
- $\mu$: media común; $\tau$: desviación entre grupos.
:::

:::formula[Posterior condicional reportada]
$$
\theta_j \mid y, \hat{\mu}, \hat{\tau} \sim \mathcal{N}\!\left((1 - \hat{B}_j)\,y_j + \hat{B}_j\,\hat{\mu},\ \Big(\frac{1}{s_j^2} + \frac{1}{\hat{\tau}^2}\Big)^{-1}\right)
$$
- $\hat{B}_j = s_j^2/(s_j^2 + \hat{\tau}^2)$; si $\hat{\tau} = 0$, todas las $\theta_j$ valen $\hat{\mu}$.
:::
