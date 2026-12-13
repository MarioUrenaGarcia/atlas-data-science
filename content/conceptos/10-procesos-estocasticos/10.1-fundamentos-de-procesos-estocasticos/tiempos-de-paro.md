---
id: tiempos-de-paro
titulo: Tiempos de paro
titulo_en: Stopping times
alias:
  - tiempo de parada
  - tiempo opcional
  - tiempo de Markov
modulo: 10
submodulo: '10.1'
orden: 6
nivel: avanzado
prerrequisitos:
  - filtraciones
etiquetas:
  - tiempos aleatorios
  - información
  - primera llegada
  - martingalas
resumen: >
  Tiempo aleatorio τ cuya ocurrencia en cada instante se decide con la información disponible hasta
  ese instante: {τ ≤ t} ∈ 𝓕ₜ. Las reglas que necesitan ver el futuro no son tiempos de paro.
formula: '\{\tau \le t\} \in \mathcal{F}_t \quad \text{para todo } t \in T'
visualizacion:
  componente: ProcessFoundations
  parametros:
    modo: tiempo-de-paro
    regla: primera-llegada
    pasos: 10
    nivel: 2
referencias:
  - clave: durrett
  - clave: ross-procesos
publicado: true
---

## Intuición

Un inversionista se pone una regla: "vendo la acción el primer día que su precio suba 10 % respecto al de compra". Cada día, con los precios observados hasta ese día, sabe si debe vender o no. Otra regla tentadora es "vendo el día en que el precio alcance su máximo del año"; pero ningún día puede saber si ese es el máximo, porque eso depende de los precios futuros.

La primera regla define un tiempo de paro y la segunda no. Un tiempo de paro es un instante aleatorio que se puede reconocer cuando llega, sin adivinar el futuro. Formalmente, la pregunta "¿ya me detuve?" debe tener respuesta con la información disponible en cada instante.

Los tiempos de paro son la versión matemática de las decisiones que se pueden ejecutar en la práctica: la primera vez que un nivel se rebasa, la primera falla de una máquina, el primer paciente que presenta un efecto adverso. Son los tiempos en los que tiene sentido "parar y mirar", y sobre ellos se demuestran resultados como el teorema de paro opcional de las martingalas, que garantiza que ninguna regla de este tipo convierte un juego justo en uno favorable.

## Definición

:::definicion[Tiempo de paro]
Sea $\{\mathcal{F}_t\}_{t \in T}$ una filtración. Una variable aleatoria $\tau : \Omega \to T \cup \{\infty\}$ es un tiempo de paro respecto a la filtración si
$$
\{\tau \le t\} \in \mathcal{F}_t \quad \text{para todo } t \in T.
$$
:::

En tiempo discreto, $T = \{0, 1, 2, \dots\}$, la condición equivale a $\{\tau = n\} \in \mathcal{F}_n$ para todo $n$: el evento "me detengo exactamente ahora" se decide con la información hasta $n$.

El ejemplo más importante es el **tiempo de primera llegada** a un conjunto $B$,
$$
\tau_B = \min\{n \ge 0 : X_n \in B\},
$$
con $\tau_B = \infty$ si el proceso nunca entra a $B$. Es un tiempo de paro de la filtración natural porque $\{\tau_B = n\} = \{X_0 \notin B, \dots, X_{n-1} \notin B, X_n \in B\}$ depende solo de $X_0, \dots, X_n$.

:::nota[Qué significa cada símbolo]
- $\tau$: tiempo aleatorio; su valor depende del resultado $\omega$.
- $T$: conjunto índice; $\infty$ representa "nunca se detiene".
- $\mathcal{F}_t$: información disponible en el instante $t$.
- $\{\tau \le t\}$: evento "ya se detuvo en el instante $t$ o antes".
- $\{\tau = n\}$: evento "se detiene exactamente en el instante $n$".
- $B$: conjunto de estados objetivo.
- $\tau_B$: primer instante en que el proceso entra a $B$.
- $X_n$: estado del proceso en el instante $n$.
:::

## Cómo usar la visualización

Una caminata de $n$ volados se revela paso a paso; la parte futura aparece punteada. En cada instante $k$ el sistema revisa todas las continuaciones posibles de lo observado y responde si ya se sabe que $\tau = k$, que $\tau < k$, que $\tau > k$, o si la respuesta depende del futuro. El panel muestra además el veredicto de la revisión exhaustiva de los $2^n$ resultados.

Los controles eligen la regla, el número de volados $n$ y el nivel $a$. El interruptor de contraejemplo muestra dos resultados que coinciden hasta $k$ y no coinciden en si $\tau = k$.

Experimentos sugeridos:

- Con "primera vez que la caminata llega al nivel a", observa que en cada $k$ la decisión nunca es indecidible.
- Cambia a "momento en que se alcanza el máximo" y activa el contraejemplo: dos trayectorias iguales hasta $k$ discrepan después, y solo una tiene su máximo en $k$.

## Ejemplo

Una clínica vigila la presión arterial de un paciente cada semana y registra si sube (S) o baja (A) un punto respecto a la semana anterior, durante 10 semanas. La caminata $S_k$ es el cambio acumulado. Se comparan dos reglas para ajustar el tratamiento:

1. **Regla 1:** ajustar la primera semana en que el cambio acumulado llegue a $+2$. En la semana $k$, el evento $\{\tau = k\}$ es "$S_1, \dots, S_{k-1}$ son menores que 2 y $S_k = 2$", que se decide con las primeras $k$ semanas. Es un tiempo de paro.
2. Para la sucesión $S, A, S, S, A, S, \dots$ la caminata vale $1, 0, 1, 2, \dots$: la regla indica ajustar en la semana 4, y en esa semana se sabe.
3. **Regla 2:** ajustar en la semana en que el cambio acumulado alcance su máximo de las 10 semanas. En la semana 4 el valor 2 puede ser el máximo o no, según lo que pase después: las continuaciones $A, A, A, A, A, A$ y $S, S, S, S, S, S$ coinciden hasta la semana 4 pero dan máximos en la semana 4 y en la semana 10. No es un tiempo de paro.
4. La primera regla se puede aplicar; la segunda solo se puede evaluar al final, en retrospectiva.

:::figura[El ejemplo de la clínica: la regla de primera llegada a 2 sobre 10 semanas. En cada semana la decisión se toma solo con lo observado.]{componente="ProcessFoundations"}
```yaml
modo: tiempo-de-paro
regla: primera-llegada
pasos: 10
nivel: 2
semilla: 4
```
:::

:::figura[El ejemplo de la clínica, regla 2: dos historias iguales hasta la mitad cuyos máximos caen en semanas distintas.]{componente="ProcessFoundations"}
```yaml
modo: tiempo-de-paro
regla: momento-del-maximo
pasos: 10
contraejemplo: true
```
:::

## Propiedades

- **Constantes.** Un instante fijo $\tau = m$ es un tiempo de paro.
- **Mínimo y máximo.** Si $\tau$ y $\sigma$ son tiempos de paro, también lo son $\min(\tau, \sigma)$ y $\max(\tau, \sigma)$; en particular, el tiempo truncado $\min(\tau, m)$.
- **Primeras llegadas sí, últimas visitas no.** El primer instante en un conjunto es un tiempo de paro; el último instante en un conjunto antes de un horizonte, en general, no.
- **Reglas con anticipación.** Un instante definido como "un paso antes de" un tiempo de paro en general no es un tiempo de paro, porque exige conocer el paso siguiente.
- **Información en el paro.** La σ-álgebra $\mathcal{F}_\tau = \{A : A \cap \{\tau \le t\} \in \mathcal{F}_t \ \forall t\}$ describe lo que se conoce en el instante aleatorio $\tau$.

:::figura[Propiedad: "primera vez con dos soles seguidos" también es tiempo de paro; se decide mirando los dos últimos volados.]{componente="ProcessFoundations"}
```yaml
modo: tiempo-de-paro
regla: dos-soles-seguidos
pasos: 10
```
:::

:::figura[Propiedad de últimas visitas: la última visita al cero antes del horizonte no es tiempo de paro; el contraejemplo muestra dos historias que solo se distinguen después.]{componente="ProcessFoundations"}
```yaml
modo: tiempo-de-paro
regla: ultimo-cero
pasos: 10
contraejemplo: true
```
:::

:::figura[Propiedad de reglas con anticipación: "un paso antes de llegar al nivel 2" exige saber el siguiente volado.]{componente="ProcessFoundations"}
```yaml
modo: tiempo-de-paro
regla: antes-de-llegar
pasos: 10
nivel: 2
contraejemplo: true
```
:::

## Errores comunes

- **Llamar tiempo de paro a cualquier tiempo aleatorio.** El momento del máximo es aleatorio pero no es tiempo de paro.
- **Creer que un tiempo de paro debe ser finito.** Puede valer $\infty$ con probabilidad positiva, como la primera llegada de una caminata con deriva negativa a un nivel alto.
- **Aplicar resultados de paro sin revisar acotamiento.** Muchos teoremas exigen que $\tau$ sea acotado o tenga esperanza finita; sin eso pueden fallar.

:::figura[Error común: con el contraejemplo apagado, la regla del máximo muestra instantes indecidibles mientras la trayectoria se revela.]{componente="ProcessFoundations"}
```yaml
modo: tiempo-de-paro
regla: momento-del-maximo
pasos: 8
```
:::

## Conexiones

Se definen a partir de las [[filtraciones]]: la condición $\{\tau \le t\} \in \mathcal{F}_t$ dice que la decisión de parar usa solo información disponible. Los tiempos de primera llegada aparecen en la [[paradoja-de-san-petersburgo]], que analiza el juego en el que se lanza una moneda hasta el primer sol, y en el [[problema-de-la-ruina-del-jugador]], donde el juego termina la primera vez que el capital toca 0 o la meta. El [[problema-de-la-secretaria]] es un problema de elección de un tiempo de paro óptimo. El [[teorema-de-paro-opcional]] dice qué ocurre con una [[martingala]] evaluada en un tiempo de paro.

## Formulario

:::formula[Tiempo de paro]
$$
\{\tau \le t\} \in \mathcal{F}_t \quad \text{para todo } t \in T
$$

- $\tau$: tiempo aleatorio.
- $\{\tau \le t\}$: evento "ya se detuvo en $t$ o antes".
- $\mathcal{F}_t$: información hasta el instante $t$.
- $T$: conjunto índice.
:::

:::formula[Versión de tiempo discreto]
$$
\{\tau = n\} \in \mathcal{F}_n \quad \text{para todo } n \ge 0
$$

- $\{\tau = n\}$: evento "se detiene exactamente en $n$".
- $n$: instante discreto.
- $\mathcal{F}_n$: información hasta $n$.
:::

:::formula[Tiempo de primera llegada]
$$
\tau_B = \min\{n \ge 0 : X_n \in B\}, \qquad \tau_B = \infty \text{ si el conjunto es vacío}
$$

- $\tau_B$: primer instante en que el proceso entra a $B$.
- $B$: conjunto objetivo de estados.
- $X_n$: estado del proceso en el instante $n$.
- $\infty$: valor que indica que nunca entra a $B$.
:::

:::formula[Evento de parada de la primera llegada]
$$
\{\tau_B = n\} = \{X_0 \notin B, \dots, X_{n-1} \notin B,\ X_n \in B\}
$$

- $\tau_B$: tiempo de primera llegada a $B$.
- $X_0, \dots, X_n$: estados hasta el instante $n$.
- $\notin$, $\in$: no pertenece, pertenece.
:::

:::formula[Información en el tiempo de paro]
$$
\mathcal{F}_\tau = \{A \in \mathcal{F} : A \cap \{\tau \le t\} \in \mathcal{F}_t \ \ \forall t\}
$$

- $\mathcal{F}_\tau$: eventos conocidos en el instante aleatorio $\tau$.
- $A$: evento.
- $\mathcal{F}$: todos los eventos.
- $\mathcal{F}_t$: información hasta $t$.
- $\forall t$: para todo instante $t$.
:::
